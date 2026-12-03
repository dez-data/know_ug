export const languages = ["en", "lug", "nyn", "ach"] as const;
export type Language = (typeof languages)[number];

const languageNames: Record<Language, string> = {
  en: "English",
  lug: "Luganda",
  nyn: "Runyankole",
  ach: "Acholi",
};

export function getLanguageName(language: Language): string {
  return languageNames[language];
}
