import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createRateLimiter,
  InMemoryRateLimiter,
} from "@/lib/crane/rate-limiter";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("InMemoryRateLimiter", () => {
  it("enforces per-minute, per-visitor daily, and total Sunbird limits", async () => {
    const limiter = new InMemoryRateLimiter({
      perMinute: 2,
      perDay: 3,
      dailySunbirdCalls: 1,
    });

    expect(await limiter.consume("visitor-a", false)).toBe(true);
    expect(await limiter.consume("visitor-a", false)).toBe(true);
    expect(await limiter.consume("visitor-a", false)).toBe(false);
    expect(await limiter.consume("visitor-b", true)).toBe(true);
    expect(await limiter.consume("visitor-c", true)).toBe(false);
  });

  it("enforces the per-visitor daily limit", async () => {
    const limiter = new InMemoryRateLimiter({
      perMinute: 10,
      perDay: 1,
      dailySunbirdCalls: 10,
    });

    expect(await limiter.consume("visitor-a", false)).toBe(true);
    expect(await limiter.consume("visitor-a", false)).toBe(false);
  });
});

describe("createRateLimiter", () => {
  it("fails closed in production without Redis credentials", () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    expect(createRateLimiter(true)).toBeNull();
  });

  it("uses the in-memory limiter outside production", () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");
    expect(createRateLimiter(false)).toBeInstanceOf(InMemoryRateLimiter);
  });
});
