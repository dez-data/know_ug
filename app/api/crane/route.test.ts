import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/crane/route";
import type { CraneResponse } from "@/lib/crane/types";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

beforeEach(() => {
  vi.stubEnv("NODE_ENV", "test");
  vi.stubEnv("CRANE_ENABLED", "true");
  vi.stubEnv("CRANE_RATE_PER_MINUTE", "100");
  vi.stubEnv("CRANE_RATE_PER_DAY", "1000");
  vi.stubEnv("CRANE_DAILY_SUNBIRD_CALLS", "1000");
});

function request(body: unknown): Request {
  return new Request("http://localhost/api/crane", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/crane", () => {
  it("does not call Sunbird for an English question", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("CRANE_ENABLED", "true");

    const response = await POST(
      request({ message: "What should I bring for a National ID?", lang: "en" }),
    );

    expect(response.status).toBe(200);
    expect((await response.json()).kind).toBe("unverified");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("serves the welcome chip intents and rejection chooser from unverified guides", async () => {
    const fetchMock = vi.fn();
    const logger = vi.spyOn(console, "info").mockImplementation(() => {});
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("CRANE_ENABLED", "true");

    const requests = [
      {
        message: "What should I bring for a National ID?",
        lang: "en",
        intent: { slug: "apply-national-id", section: "bring" },
      },
      {
        message: "Where do I go to register a business name?",
        lang: "en",
        intent: { slug: "register-business-name", section: "where" },
      },
      {
        message: "How long does a passport take?",
        lang: "en",
        intent: { slug: "apply-passport", section: "time" },
      },
      {
        message: "Why do applications get turned back?",
        lang: "en",
      },
      {
        message: "What documents do I need for a passport?",
        lang: "en",
      },
      {
        message: "How much does a passport cost?",
        lang: "en",
      },
      {
        message: "Where is the business registration office?",
        lang: "en",
      },
      {
        message: "How long is a passport processing time?",
        lang: "en",
      },
    ];
    const results: CraneResponse[] = [];
    for (const payload of requests) {
      const response = await POST(request(payload));
      expect(response.status).toBe(200);
      results.push((await response.json()) as CraneResponse);
    }

    for (const index of [0, 1, 2, 4, 5, 6, 7]) {
      expect(results[index].kind).toBe("unverified");
      expect(results[index].text).toContain("I can’t tell you the");
      expect(results[index].suggestedQuestions).toHaveLength(3);
      expect(results[index].sources).toHaveLength(1);
    }
    expect(results[3].kind).toBe("whichGuide");
    expect(results[3].chips).toHaveLength(3);
    expect(
      results[3].chips?.map((chip) =>
        chip.intent.section,
      ),
    ).toEqual(["rejection", "rejection", "rejection"]);
    expect(fetchMock).not.toHaveBeenCalled();
    const logs = logger.mock.calls.map(([line]) =>
      JSON.parse(String(line)) as { sunbirdCalled: boolean },
    );
    expect(logs).toHaveLength(requests.length);
    expect(logs.every((line) => line.sunbirdCalled === false)).toBe(true);
    const logText = logger.mock.calls.flat().join(" ");
    expect(
      requests.some(({ message }) => logText.includes(message)),
    ).toBe(false);
  });

  it("translates a Luganda question exactly once before matching", async () => {
    let requestInit: RequestInit | undefined;
    const fetchMock = vi.fn(
      async (_input: RequestInfo | URL, init?: RequestInit) => {
        requestInit = init;
        return new Response(
        JSON.stringify({
          status: "COMPLETED",
          output: { translated_text: "What should I bring for a passport?" },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
        );
      },
    );
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("CRANE_ENABLED", "true");
    vi.stubEnv("SUNBIRD_API_TOKEN", "test-token");

    const response = await POST(
      request({ message: "Biki bye nnina okuleeta?", lang: "lug" }),
    );

    expect(response.status).toBe(200);
    expect((await response.json()).kind).toBe("unverified");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body = JSON.parse(String(requestInit?.body)) as Record<string, string>;
    expect(body.source_language).toBe("lug");
    expect(body.target_language).toBe("eng");
  });

  it("does not translate a structured intent, regardless of language", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("CRANE_ENABLED", "true");

    const response = await POST(
      request({
        message: "What should I bring for a National ID?",
        lang: "lug",
        intent: { slug: "apply-national-id", section: "bring" },
      }),
    );

    expect(response.status).toBe(200);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns unavailable when question translation fails", async () => {
    const fetchMock = vi.fn(
      async () => new Response("translation failed", { status: 500 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("CRANE_ENABLED", "true");
    vi.stubEnv("SUNBIRD_API_TOKEN", "test-token");

    const response = await POST(request({ message: "Luganda question", lang: "lug" }));

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: { code: "unavailable" } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("fails closed in production without Redis, even when enabled", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("CRANE_ENABLED", "true");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "");

    const response = await POST(
      request({ message: "What should I bring for a National ID?", lang: "en" }),
    );

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: { code: "unavailable" } });
  });

  it("fails closed in production when CRANE_ENABLED is false", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("CRANE_ENABLED", "false");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.example");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "test-token");

    const response = await POST(
      request({ message: "What should I bring for a National ID?", lang: "en" }),
    );

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: { code: "unavailable" } });
  });

  it("rejects cross-origin requests", async () => {
    const response = await POST(
      new Request("http://localhost/api/crane", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "https://attacker.example",
        },
        body: JSON.stringify({ message: "Where is the passport office?", lang: "en" }),
      }),
    );

    expect(response.status).toBe(400);
  });

  it("returns privacy copy without an external call or logging the private message", async () => {
    const privateMessage = "My National ID is CM123456789012";
    const fetchMock = vi.fn();
    const logger = vi.spyOn(console, "info").mockImplementation(() => {});
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("CRANE_ENABLED", "true");

    const response = await POST(
      request({ message: privateMessage, lang: "en" }),
    );
    const body = await response.text();

    expect(response.status).toBe(200);
    expect(body).toContain("Please don’t type personal details");
    expect(body).not.toContain(privateMessage);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(logger.mock.calls.flat().join(" ")).not.toContain(privateMessage);
  });
});
