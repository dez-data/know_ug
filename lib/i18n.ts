import { cookies, headers } from "next/headers";
import english from "@/content/ui/en.json";
import { languages, type Language } from "@/lib/languages";
export type TranslationKey = keyof typeof english;

const dictionaries: Record<Language, typeof english> = {
  en: english,
  lug: english,
  nyn: english,
  ach: english,
};

function isLanguage(value: string | null | undefined): value is Language {
  return languages.some((language) => language === value);
}

export async function getSelectedLanguage(): Promise<Language> {
  const requestHeaders = await headers();
  const headerLanguage = requestHeaders.get("x-selected-language");

  if (isLanguage(headerLanguage)) {
    return headerLanguage;
  }

  const cookieStore = await cookies();
  const cookieLanguage = cookieStore.get("lang")?.value;

  return isLanguage(cookieLanguage) ? cookieLanguage : "en";
}

export async function t(
  key: TranslationKey,
  vars: Record<string, string | number> = {},
): Promise<string> {
  const language = await getSelectedLanguage();
  const template = dictionaries[language][key];

  return template.replace(/\{([^}]+)\}/g, (placeholder, name: string) => {
    return Object.hasOwn(vars, name) ? String(vars[name]) : placeholder;
  });
}
