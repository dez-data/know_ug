import "server-only";

import type { Language } from "@/lib/languages";
import {
  buildChatTranslationPrompt,
  type PromptVariant,
  type TranslationGlossary,
} from "@/lib/sunbird/prompts";
import { SunbirdTranslateError } from "@/lib/sunbird/translate";

const endpoint = "https://api.sunbird.ai/tasks/chat/completions";
const requestTimeoutMs = 30_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function translateTextWithChat(options: {
  text: string;
  target: Exclude<Language, "en">;
  promptVariant: PromptVariant;
  glossary?: TranslationGlossary;
}): Promise<string> {
  const token = process.env.SUNBIRD_API_TOKEN;
  if (!token) {
    throw new SunbirdTranslateError(
      "SUNBIRD_API_TOKEN is not configured.",
      "auth",
    );
  }

  const prompt = buildChatTranslationPrompt({
    english: options.text,
    language: options.target,
    variant: options.promptVariant,
    glossary: options.glossary,
  });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), requestTimeoutMs);
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        model: "sunflower-9b",
        messages: [{ role: "user", content: prompt }],
        temperature: 0,
        stream: false,
      }),
      signal: controller.signal,
    });
  } catch {
    throw new SunbirdTranslateError(
      controller.signal.aborted
        ? "Sunbird chat translation request timed out."
        : "Sunbird chat translation request failed.",
      controller.signal.aborted ? "unavailable" : "request",
    );
  } finally {
    clearTimeout(timeout);
  }

  if (response.status === 401 || response.status === 403) {
    throw new SunbirdTranslateError(
      "Sunbird rejected the configured credentials.",
      "auth",
    );
  }
  if (!response.ok) {
    throw new SunbirdTranslateError(
      `Sunbird chat translation failed with HTTP ${response.status}.`,
      response.status === 429 ? "rate_limit" : "request",
    );
  }

  let result: unknown;
  try {
    result = await response.json() as unknown;
  } catch {
    throw new SunbirdTranslateError(
      "Sunbird returned an invalid chat response.",
      "failed_output",
    );
  }
  if (!isRecord(result) || !Array.isArray(result.choices)) {
    throw new SunbirdTranslateError(
      "Sunbird returned an invalid chat response.",
      "failed_output",
    );
  }
  const firstChoice = result.choices[0];
  const message =
    isRecord(firstChoice) && isRecord(firstChoice.message)
      ? firstChoice.message
      : undefined;
  const content = message?.content;
  if (typeof content !== "string" || content.trim() === "") {
    throw new SunbirdTranslateError(
      "Sunbird returned an empty chat translation.",
      "failed_output",
    );
  }
  return content.trim();
}
