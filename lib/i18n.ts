import english from "@/content/ui/en.json";
import type { Language } from "@/lib/languages";
export type TranslationKey = keyof typeof english;

const dictionaries: Partial<Record<Language, typeof english>> = {
  en: english,
};

export function t(
  language: Language,
  key: TranslationKey,
  vars: Record<string, string | number> = {},
): string {
  const template = dictionaries[language]?.[key] ?? english[key];

  return template.replace(/\{([^}]+)\}/g, (placeholder, name: string) => {
    return Object.hasOwn(vars, name) ? String(vars[name]) : placeholder;
  });
}
