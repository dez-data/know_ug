import "server-only";

import english from "@/content/ui/en.json";
import { getLanguageName, languages, type Language } from "@/lib/languages";
import { t, type TranslationScope } from "@/lib/i18n";
import type { CraneStringKey, CraneStringsData } from "./strings-types";

export function getCraneStrings(
  language: Language,
  scope: TranslationScope,
): CraneStringsData {
  const dictionary: CraneStringsData["dictionary"] = {};
  for (const key of Object.keys(english)) {
    if (
      key.startsWith("crane.") ||
      key.startsWith("status.") ||
      key === "ai.translated"
    ) {
      dictionary[key as CraneStringKey] = t(
        language,
        key as keyof typeof english,
        {},
        scope.report,
      );
    }
  }

  const languageNames = Object.fromEntries(
    languages.map((item) => [item, getLanguageName(item)]),
  ) as Record<Language, string>;

  return {
    dictionary,
    languageNames,
    languageGroup: t(language, "lang.group", {}, scope.report),
  };
}
