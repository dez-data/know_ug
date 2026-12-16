import { languageReadiness } from "@/lib/language-readiness";

export const languageConfig = {
  en: {
    code: "en",
    htmlLang: "en",
    englishName: "English",
    apiCode: "eng",
    translationReady: false,
  },
  lug: {
    code: "lug",
    htmlLang: "lg",
    englishName: "Luganda",
    apiCode: "lug",
    translationReady: languageReadiness.lug.translationReady,
  },
  nyn: {
    code: "nyn",
    htmlLang: "nyn",
    englishName: "Runyankole",
    apiCode: "nyn",
    translationReady: languageReadiness.nyn.translationReady,
  },
  ach: {
    code: "ach",
    htmlLang: "ach",
    englishName: "Acholi",
    apiCode: "ach",
    translationReady: languageReadiness.ach.translationReady,
  },
} as const;

export const languages = Object.keys(languageConfig) as Language[];
export type Language = keyof typeof languageConfig;

export function isLanguage(value: string): value is Language {
  return Object.hasOwn(languageConfig, value);
}

export function getLanguageName(language: Language): string {
  return languageConfig[language].englishName;
}

export function getHtmlLanguageCode(language: Language): string {
  return languageConfig[language].htmlLang;
}

export function getApiLanguageCode(language: Language): string {
  return languageConfig[language].apiCode;
}

export function isTranslationReady(language: Language): boolean {
  return languageConfig[language].translationReady;
}

export function localizedHref(language: Language, path: string): string {
  const unprefixedPath =
    path.replace(/^\/(?:en|lug|nyn|ach)(?=\/|$)/, "") || "/";
  const normalizedPath = unprefixedPath.startsWith("/")
    ? unprefixedPath
    : `/${unprefixedPath}`;

  if (language === "en") {
    return normalizedPath;
  }

  return normalizedPath === "/" ? `/${language}` : `/${language}${normalizedPath}`;
}
