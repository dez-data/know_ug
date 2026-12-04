export const languages = ["en", "lug", "nyn", "ach"] as const;
export type Language = (typeof languages)[number];

export const htmlLanguageCodes: Record<Language, string> = {
  en: "en",
  lug: "lg",
  nyn: "nyn",
  ach: "ach",
};

export const languageReady: Record<Language, boolean> = {
  en: true,
  lug: false,
  nyn: false,
  ach: false,
};

const languageNames: Record<Language, string> = {
  en: "English",
  lug: "Luganda",
  nyn: "Runyankole",
  ach: "Acholi",
};

export function isLanguage(value: string): value is Language {
  return languages.some((language) => language === value);
}

export function getLanguageName(language: Language): string {
  return languageNames[language];
}

export function localizedHref(language: Language, path: string): string {
  const unprefixedPath = path.replace(/^\/(?:en|lug|nyn|ach)(?=\/|$)/, "") || "/";
  const normalizedPath = unprefixedPath.startsWith("/")
    ? unprefixedPath
    : `/${unprefixedPath}`;

  if (language === "en") {
    return normalizedPath;
  }

  return normalizedPath === "/" ? `/${language}` : `/${language}${normalizedPath}`;
}
