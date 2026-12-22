import readinessData from "@/content/config/languages.json";

const translationLanguages = ["lug", "nyn", "ach"] as const;

export type TranslationLanguage = (typeof translationLanguages)[number];
export type LanguageReadinessConfig = Record<
  TranslationLanguage,
  { translationReady: boolean }
>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function loadLanguageReadinessConfig(
  value: unknown,
): LanguageReadinessConfig {
  if (!isRecord(value)) {
    throw new Error("content/config/languages.json: expected an object.");
  }

  const actualLanguages = Object.keys(value);
  const missingLanguages = translationLanguages.filter(
    (language) => !Object.hasOwn(value, language),
  );
  const unexpectedLanguages = actualLanguages.filter(
    (language) =>
      !translationLanguages.some((expected) => expected === language),
  );

  if (missingLanguages.length > 0 || unexpectedLanguages.length > 0) {
    throw new Error(
      `content/config/languages.json: expected exactly ${translationLanguages.join(", ")}.`,
    );
  }

  const getEntry = (
    language: TranslationLanguage,
  ): LanguageReadinessConfig[TranslationLanguage] => {
    const entry = value[language];
    if (!isRecord(entry) || typeof entry.translationReady !== "boolean") {
      throw new Error(
        `content/config/languages.json: ${language}.translationReady must be a boolean.`,
      );
    }
    if (entry.override !== undefined && (!isRecord(entry.override) ||
      typeof entry.override.reason !== "string" ||
      typeof entry.override.date !== "string" ||
      typeof entry.override.handle !== "string")) {
      throw new Error(`content/config/languages.json: ${language}.override is invalid.`);
    }
    return { translationReady: entry.translationReady };
  };

  return {
    lug: getEntry("lug"),
    nyn: getEntry("nyn"),
    ach: getEntry("ach"),
  };
}

export const languageReadiness = loadLanguageReadinessConfig(readinessData);
