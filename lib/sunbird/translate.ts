import "server-only";

import { getApiLanguageCode, type Language } from "@/lib/languages";

type TranslateTextOptions = {
  text: string;
  target: Language;
  source?: Language;
  maxAttempts?: number;
};

type SunbirdSuccess = {
  id: string;
  status: "COMPLETED";
  output: {
    translated_text?: string;
    text?: string;
    source_language: string;
    target_language: string;
  };
};

export type SunbirdErrorCode =
  | "auth"
  | "rate_limit"
  | "unsupported_language"
  | "failed_output"
  | "unavailable"
  | "request";

export class SunbirdTranslateError extends Error {
  constructor(
    message: string,
    public readonly code: SunbirdErrorCode,
    public readonly retryAfterMs?: number,
  ) {
    super(message);
    this.name = "SunbirdTranslateError";
  }
}

const endpoint =
  process.env.SUNBIRD_TRANSLATE_URL ??
  "https://api.sunbird.ai/tasks/translate";
const requestTimeoutMs = 30_000;
const maxAttempts = 3;

function parseRetryAfter(value: string | null): number | undefined {
  if (!value) {
    return undefined;
  }
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds >= 0) {
    return seconds * 1000;
  }
  const date = Date.parse(value);
  return Number.isNaN(date) ? undefined : Math.max(0, date - Date.now());
}

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export async function translateText({
  text,
  target,
  source = "en",
  maxAttempts: attemptLimit = maxAttempts,
}: TranslateTextOptions): Promise<string> {
  const token = process.env.SUNBIRD_API_TOKEN;
  if (!token) {
    throw new SunbirdTranslateError(
      "SUNBIRD_API_TOKEN is not configured.",
      "auth",
    );
  }

  for (let attempt = 1; attempt <= attemptLimit; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), requestTimeoutMs);
    let response: Response;

    try {
      response = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          source_language: getApiLanguageCode(source),
          target_language: getApiLanguageCode(target),
          text,
        }),
        signal: controller.signal,
      });
    } catch {
      if (controller.signal.aborted) {
        const timeoutError = new SunbirdTranslateError(
          "Sunbird translation request timed out.",
          "unavailable",
        );
        if (attempt < attemptLimit) {
          await delay(250 * 2 ** (attempt - 1));
          continue;
        }
        throw timeoutError;
      }
      const requestError = new SunbirdTranslateError(
        "Sunbird translation request failed.",
        "request",
      );
      throw requestError;
    } finally {
      clearTimeout(timeout);
    }

    if (response.status === 401 || response.status === 403) {
      throw new SunbirdTranslateError(
        "Sunbird rejected the configured credentials.",
        "auth",
      );
    }
    if (response.status === 429) {
      throw new SunbirdTranslateError(
        "Sunbird rate limit reached.",
        "rate_limit",
        parseRetryAfter(response.headers.get("Retry-After")),
      );
    }
    if (response.status === 400) {
      throw new SunbirdTranslateError(
        "Sunbird rejected the language or translation request.",
        "unsupported_language",
      );
    }
    if (response.status === 502) {
      if (attempt < attemptLimit) {
        await delay(250 * 2 ** (attempt - 1));
        continue;
      }
      throw new SunbirdTranslateError(
        "Sunbird returned an empty or failed translation.",
        "failed_output",
      );
    }
    if (response.status === 503) {
      if (attempt < attemptLimit) {
        await delay(250 * 2 ** (attempt - 1));
        continue;
      }
      throw new SunbirdTranslateError(
        "Sunbird is still loading or unavailable.",
        "unavailable",
      );
    }
    if (!response.ok) {
      throw new SunbirdTranslateError(
        `Sunbird translation failed with HTTP ${response.status}.`,
        "request",
      );
    }

    let result: SunbirdSuccess;
    try {
      result = (await response.json()) as SunbirdSuccess;
    } catch {
      throw new SunbirdTranslateError(
        "Sunbird returned an invalid response.",
        "failed_output",
      );
    }

    if (result.status !== "COMPLETED") {
      throw new SunbirdTranslateError(
        "Sunbird returned an incomplete translation.",
        "failed_output",
      );
    }
    const translated = result.output?.translated_text ?? result.output?.text;
    if (typeof translated !== "string" || translated.trim() === "") {
      if (attempt < attemptLimit) {
        await delay(250 * 2 ** (attempt - 1));
        continue;
      }
      throw new SunbirdTranslateError(
        "Sunbird returned an empty translation.",
        "failed_output",
      );
    }

    return translated;
  }

  throw new SunbirdTranslateError(
    "Sunbird translation failed after retries.",
    "failed_output",
  );
}
