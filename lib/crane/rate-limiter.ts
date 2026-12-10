import { createHmac, randomBytes } from "node:crypto";

export type RateLimitConfig = {
  perMinute: number;
  perDay: number;
  dailySunbirdCalls: number;
};

export interface RateLimiter {
  consume(visitorId: string, usesSunbird: boolean): Promise<boolean>;
}

const processHashSalt = randomBytes(32);

function readLimit(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") {
    return fallback;
  }
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new Error(`Invalid ${name} configuration.`);
  }
  return value;
}

export function getRateLimitConfig(): RateLimitConfig {
  return {
    perMinute: readLimit("CRANE_RATE_PER_MINUTE", 8),
    perDay: readLimit("CRANE_RATE_PER_DAY", 60),
    dailySunbirdCalls: readLimit("CRANE_DAILY_SUNBIRD_CALLS", 300),
  };
}

export function hashVisitorIp(ip: string, day = new Date().toISOString().slice(0, 10)): string {
  const salt = process.env.UPSTASH_REDIS_REST_TOKEN ?? processHashSalt;
  return createHmac("sha256", salt).update(`${day}:${ip}`).digest("hex");
}

function secondsUntilUtcDayEnds(now: Date): number {
  const tomorrow = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
  );
  return Math.max(1, Math.ceil((tomorrow - now.getTime()) / 1000));
}

const redisRateScript = `
local minute_count = tonumber(redis.call("GET", KEYS[1]) or "0")
local daily_count = tonumber(redis.call("GET", KEYS[2]) or "0")
local sunbird_count = tonumber(redis.call("GET", KEYS[3]) or "0")
if minute_count >= tonumber(ARGV[1]) or daily_count >= tonumber(ARGV[2]) then
  return "limited"
end
if ARGV[4] == "1" and sunbird_count >= tonumber(ARGV[3]) then
  return "limited"
end
if redis.call("INCR", KEYS[1]) == 1 then
  redis.call("EXPIRE", KEYS[1], tonumber(ARGV[5]))
end
if redis.call("INCR", KEYS[2]) == 1 then
  redis.call("EXPIRE", KEYS[2], tonumber(ARGV[6]))
end
if ARGV[4] == "1" and redis.call("INCR", KEYS[3]) == 1 then
  redis.call("EXPIRE", KEYS[3], tonumber(ARGV[6]))
end
return "ok"
`;

export class InMemoryRateLimiter implements RateLimiter {
  private readonly counters = new Map<string, { count: number; expiresAt: number }>();

  constructor(
    private readonly config: RateLimitConfig = getRateLimitConfig(),
    private readonly now: () => Date = () => new Date(),
  ) {}

  async consume(visitorId: string, usesSunbird: boolean): Promise<boolean> {
    const now = this.now();
    const timestamp = now.getTime();
    const minuteKey = `minute:${visitorId}:${now.toISOString().slice(0, 16)}`;
    const dailyKey = `visitor-day:${visitorId}:${now.toISOString().slice(0, 10)}`;
    const sunbirdKey = `sunbird-day:${now.toISOString().slice(0, 10)}`;
    const minute = this.getCount(minuteKey, timestamp);
    const daily = this.getCount(dailyKey, timestamp);
    const sunbird = this.getCount(sunbirdKey, timestamp);

    if (
      minute.count >= this.config.perMinute ||
      daily.count >= this.config.perDay ||
      (usesSunbird && sunbird.count >= this.config.dailySunbirdCalls)
    ) {
      return false;
    }

    this.increment(minuteKey, minute, timestamp + 60_000);
    this.increment(
      dailyKey,
      daily,
      timestamp + secondsUntilUtcDayEnds(now) * 1000,
    );
    if (usesSunbird) {
      this.increment(
        sunbirdKey,
        sunbird,
        timestamp + secondsUntilUtcDayEnds(now) * 1000,
      );
    }
    return true;
  }

  private getCount(
    key: string,
    now: number,
  ): { count: number; expiresAt: number } {
    const current = this.counters.get(key);
    if (!current || current.expiresAt <= now) {
      return { count: 0, expiresAt: 0 };
    }
    return current;
  }

  private increment(
    key: string,
    current: { count: number; expiresAt: number },
    expiresAt: number,
  ): void {
    this.counters.set(key, {
      count: current.count + 1,
      expiresAt: current.count === 0 ? expiresAt : current.expiresAt,
    });
  }
}

export class UpstashRateLimiter implements RateLimiter {
  constructor(
    private readonly url: string,
    private readonly token: string,
    private readonly config: RateLimitConfig = getRateLimitConfig(),
    private readonly fetcher: typeof fetch = fetch,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async consume(visitorId: string, usesSunbird: boolean): Promise<boolean> {
    const now = this.now();
    const minute = now.toISOString().slice(0, 16);
    const day = now.toISOString().slice(0, 10);
    const response = await this.fetcher(this.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        "EVAL",
        redisRateScript,
        "3",
        `crane:minute:${visitorId}:${minute}`,
        `crane:visitor-day:${visitorId}:${day}`,
        `crane:sunbird-day:${day}`,
        String(this.config.perMinute),
        String(this.config.perDay),
        String(this.config.dailySunbirdCalls),
        usesSunbird ? "1" : "0",
        "60",
        String(secondsUntilUtcDayEnds(now)),
      ]),
    });
    if (!response.ok) {
      throw new Error("Rate limiter request failed.");
    }
    const result = (await response.json()) as { result?: unknown };
    if (result.result === "ok") {
      return true;
    }
    if (result.result === "limited") {
      return false;
    }
    throw new Error("Rate limiter returned an invalid response.");
  }
}

let developmentRateLimiter: InMemoryRateLimiter | undefined;

export function createRateLimiter(
  production = process.env.NODE_ENV === "production",
): RateLimiter | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  const config = getRateLimitConfig();
  if (url && token) {
    return new UpstashRateLimiter(url, token, config);
  }
  if (production) {
    return null;
  }
  developmentRateLimiter ??= new InMemoryRateLimiter(config);
  return developmentRateLimiter;
}
