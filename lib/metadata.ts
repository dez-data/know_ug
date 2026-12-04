import type { Metadata } from "next";
import {
  isTranslationReady,
  languages,
  localizedHref,
  type Language,
} from "@/lib/languages";

type LocalizedMetadataOptions = {
  title: string;
  description?: string;
  index?: boolean;
};

export function getLocalizedMetadata(
  language: Language,
  path: string,
  options: LocalizedMetadataOptions,
): Metadata {
  const alternates: Record<string, string> = {};
  for (const alternateLanguage of languages) {
    if (isTranslationReady(alternateLanguage)) {
      alternates[alternateLanguage] = localizedHref(alternateLanguage, path);
    }
  }
  if (isTranslationReady("en")) {
    alternates["x-default"] = localizedHref("en", path);
  }

  return {
    title: options.title,
    description: options.description,
    alternates: {
      canonical: localizedHref(language, path),
      languages: alternates,
    },
    robots: {
      index: options.index !== false && isTranslationReady(language),
      follow: true,
    },
  };
}
