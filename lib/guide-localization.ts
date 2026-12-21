import "server-only";

import {
  getTranslationEntryFile,
  type TranslationReport,
} from "@/lib/i18n";
import type { Language } from "@/lib/languages";
import type { Guide } from "@/lib/guides";
import { guideSectionKeys } from "@/lib/guide-sections";
import type { TranslationEntry } from "@/lib/translation/types";
import { sourceHash } from "@/lib/translation/hash";
import { getUntranslatedAllowed } from "@/lib/config-loaders";
import { isTranslatableString } from "@/lib/translation-notices";

type GuideTextField = "title" | "summary" | "agency" | "category";
type LocalizationOptions = {
  includeVerifiedItems?: boolean;
  fields?: GuideTextField[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseEntry(value: unknown, key: string): TranslationEntry | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (
    !isRecord(value) ||
    typeof value.text !== "string" ||
    typeof value.sourceHash !== "string" ||
    (value.status !== "machine" && value.status !== "edited" && value.status !== "reviewed") ||
    typeof value.needsReview !== "boolean" ||
    typeof value.translatedOn !== "string" ||
    (value.reviewedOn !== undefined && typeof value.reviewedOn !== "string")
  ) {
    throw new Error(`Invalid guide translation entry "${key}".`);
  }
  return value as TranslationEntry;
}

function resolveField(
  language: Language,
  source: string,
  value: unknown,
  key: string,
  report: TranslationReport,
): string {
  if (language === "en") {
    return source;
  }
  if (!isTranslatableString(key, source, getUntranslatedAllowed())) {
    return source;
  }
  const entry = parseEntry(value, key);
  if (!entry) {
    report.fellBackToEnglish = true;
    report.missingKeys.push(key);
    return source;
  }
  if (entry.sourceHash !== sourceHash(source)) {
    report.fellBackToEnglish = true;
    report.staleKeys.push(key);
    return source;
  }
  if (entry.status === "machine" || entry.status === "edited") {
    report.hasMachineOnly = true;
    if (entry.status === "machine") report.machineKeys.push(key);
    if (entry.status === "edited") report.editedKeys.push(key);
  }
  return entry.text;
}

export function localizeGuide(
  guide: Guide,
  language: Language,
  report: TranslationReport,
  options: LocalizationOptions = {},
): Guide {
  if (language === "en") {
    return guide;
  }

  const file = getTranslationEntryFile(language, `guides/${guide.slug}.json`);
  if (!isRecord(file)) {
    throw new Error(`Invalid guide translation file for "${guide.slug}".`);
  }

  if (file.sections !== undefined && !isRecord(file.sections)) {
    throw new Error(`Invalid guide sections translation for "${guide.slug}".`);
  }
  const sections = isRecord(file.sections) ? file.sections : {};
  const localizedSections = { ...guide.sections };
  if (options.includeVerifiedItems !== false) {
    for (const sectionKey of guideSectionKeys) {
      const section = guide.sections[sectionKey];
      if (section.status !== "verified") {
        continue;
      }

      const sectionEntry = sections[sectionKey];
      if (sectionEntry !== undefined && !isRecord(sectionEntry)) {
        throw new Error(
          `Invalid section translations for "${guide.slug}.${sectionKey}".`,
        );
      }
      const translationItems = isRecord(sectionEntry) ? sectionEntry : {};
      localizedSections[sectionKey] = {
        ...section,
        items: section.items.map((item, index) =>
          resolveField(
            language,
            item,
            translationItems[String(index)],
            `${guide.slug}.sections.${sectionKey}.${index}`,
            report,
          ),
        ),
      };
    }
  }

  const fields = new Set(options.fields ?? [
    "title",
    "summary",
    "agency",
    "category",
  ]);
  return {
    ...guide,
    title: fields.has("title")
      ? resolveField(language, guide.title, file.title, `${guide.slug}.title`, report)
      : guide.title,
    summary: fields.has("summary")
      ? resolveField(
          language,
          guide.summary,
          file.summary,
          `${guide.slug}.summary`,
          report,
        )
      : guide.summary,
    agency: fields.has("agency")
      ? resolveField(
          language,
          guide.agency,
          file.agency,
          `${guide.slug}.agency`,
          report,
        )
      : guide.agency,
    category: fields.has("category")
      ? resolveField(
          language,
          guide.category,
          file.category,
          `${guide.slug}.category`,
          report,
        )
      : guide.category,
    sections: localizedSections,
  };
}
