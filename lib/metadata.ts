import type { Metadata } from "next";
import {
  languageReady,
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
  const alternates: Record<string, string> = {
    "x-default": localizedHref("en", path),
  };
  for (const alternateLanguage of languages) {
    alternates[alternateLanguage] = localizedHref(alternateLanguage, path);
  }

  return {
    title: options.title,
    description: options.description,
    alternates: {
      canonical: localizedHref(language, path),
      languages: alternates,
    },
    robots: {
      index: options.index !== false && languageReady[language],
      follow: true,
    },
  };
}
