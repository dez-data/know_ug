import { readdirSync, readFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import englishUi from "@/content/ui/en.json";
import type { Guide } from "@/lib/guides";
import { guideSectionKeys } from "@/lib/guide-sections";
import {
  isTranslationReady,
  languages,
  type Language,
} from "@/lib/languages";
import {
  getProtectionFailures,
} from "@/lib/translation/protect";
import { sourceHash } from "@/lib/translation/hash";
import {
  getUnmatchedGlossaryTerms,
  loadTranslationGlossary,
  type TranslationGlossary,
} from "@/lib/sunbird/prompts";
import { isTranslationEntry } from "./translation-data";
import type { TranslationEntry } from "@/lib/translation/types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function fail(file: string, key: string, message: string): never {
  throw new Error(`${file}: ${key}: ${message}`);
}

function placeholders(text: string): string[] {
  return Array.from(text.matchAll(/\{[^{}]+\}/g), ([value]) => value).sort();
}

function validateEntry(
  value: unknown,
  english: string,
  file: string,
  key: string,
  language: Language,
  glossary: TranslationGlossary,
): asserts value is TranslationEntry {
  if (!isTranslationEntry(value)) {
    fail(file, key, "invalid translation entry.");
  }
  if (!value.text.trim()) {
    fail(file, key, "translation text is empty.");
  }
  if (value.sourceHash !== sourceHash(english)) {
    fail(file, key, "sourceHash does not match the current English source.");
  }
  if (
    JSON.stringify(placeholders(english)) !==
    JSON.stringify(placeholders(value.text))
  ) {
    fail(file, key, "placeholders are missing or extra.");
  }
  const protectionFailures = getProtectionFailures(english, value.text);
  if (protectionFailures.length > 0) {
    fail(file, key, protectionFailures.join(" "));
  }
  if (language !== "en") {
    for (const { source, target } of getUnmatchedGlossaryTerms(
      english,
      value.text,
      language,
      glossary,
    )) {
      console.warn(
        `${file}: ${key}: glossary term "${source}" is not present as "${target}".`,
      );
    }
  }
  if (
    value.status === "reviewed" &&
    (!value.reviewedBy?.trim() || !isIsoDate(value.translatedOn))
  ) {
    fail(file, key, "reviewed entries need reviewedBy and a valid date.");
  }
}

function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const timestamp = Date.parse(`${value}T00:00:00.000Z`);
  return (
    Number.isFinite(timestamp) &&
    new Date(timestamp).toISOString().slice(0, 10) === value
  );
}

function loadGuideSources(): Map<string, Guide> {
  const directory = resolve(process.cwd(), "content", "guides");
  const guides = new Map<string, Guide>();
  for (const filename of readdirSync(directory).filter((name) =>
    name.endsWith(".json"),
  )) {
    const guide = JSON.parse(
      readFileSync(join(directory, filename), "utf8"),
    ) as Guide;
    guides.set(guide.slug, guide);
  }
  return guides;
}

function validateUiFile(
  language: Language,
  glossary: TranslationGlossary,
): number {
  const path = join(
    process.cwd(),
    "content",
    "translations",
    language,
    "ui.json",
  );
  let entries: unknown;
  try {
    entries = JSON.parse(readFileSync(path, "utf8")) as unknown;
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return 0;
    }
    throw error;
  }
  if (!isRecord(entries)) {
    fail(path, "ui", "translation file must be an object.");
  }

  let count = 0;
  for (const key of Object.keys(englishUi)) {
    if (!Object.hasOwn(entries, key)) {
      fail(path, key, "missing UI translation.");
    }
  }
  for (const [key, value] of Object.entries(entries)) {
    if (!Object.hasOwn(englishUi, key)) {
      fail(path, key, "translation key does not exist in English.");
    }
    validateEntry(
      value,
      englishUi[key as keyof typeof englishUi],
      path,
      key,
      language,
      glossary,
    );
    if (
      language === "lug" &&
      isTranslationReady(language) &&
      (value.status !== "reviewed" || value.needsReview)
    ) {
      fail(path, key, "Luganda release copy must be reviewed and not need review.");
    }
    count += 1;
  }
  return count;
}

function validateGuideFile(
  path: string,
  guide: Guide | undefined,
  language: Language,
  glossary: TranslationGlossary,
): number {
  if (!guide) {
    fail(path, basename(path), "translation exists for an unknown guide.");
  }
  const entries = JSON.parse(readFileSync(path, "utf8")) as unknown;
  if (!isRecord(entries)) {
    fail(path, "guide", "translation file must be an object.");
  }
  let count = 0;

  for (const field of ["title", "summary", "agency", "category"] as const) {
    const value = entries[field];
    if (value === undefined) {
      fail(path, field, "missing guide translation.");
    }
    validateEntry(value, guide[field], path, field, language, glossary);
    if (
      language === "lug" &&
      isTranslationReady(language) &&
      (value.status !== "reviewed" || value.needsReview)
    ) {
      fail(path, field, "Luganda release copy must be reviewed and not need review.");
    }
    count += 1;
  }

  const sections = entries.sections;
  if (sections !== undefined && !isRecord(sections)) {
    fail(path, "sections", "must be an object.");
  }
  if (isRecord(sections)) {
    for (const [sectionKey, values] of Object.entries(sections)) {
      if (!guideSectionKeys.includes(sectionKey as (typeof guideSectionKeys)[number])) {
        fail(path, `sections.${sectionKey}`, "unknown guide section.");
      }
      const section = guide.sections[sectionKey as keyof Guide["sections"]];
      if (section.status !== "verified") {
        fail(path, `sections.${sectionKey}`, "guide section is not verified.");
      }
      if (!isRecord(values)) {
        fail(path, `sections.${sectionKey}`, "must be an object keyed by item index.");
      }
      for (const [rawIndex, value] of Object.entries(values)) {
        const index = Number(rawIndex);
        const english = Number.isInteger(index) && index >= 0
          ? section.items[index]
          : undefined;
        if (english === undefined) {
          fail(path, `sections.${sectionKey}.${rawIndex}`, "no verified English item exists.");
        }
        validateEntry(
          value,
          english,
          path,
          `sections.${sectionKey}.${rawIndex}`,
          language,
          glossary,
        );
        count += 1;
      }
    }
  }

  const unknownFields = Object.keys(entries).filter(
    (key) =>
      !["title", "summary", "agency", "category", "sections"].includes(key),
  );
  if (unknownFields.length > 0) {
    fail(path, unknownFields[0], "unknown guide translation field.");
  }
  return count;
}

function run(): void {
  const root = join(process.cwd(), "content", "translations");
  let count = 0;
  const glossary = loadTranslationGlossary();
  const guideSources = loadGuideSources();
  for (const language of languages) {
    if (language === "en") {
      continue;
    }
    count += validateUiFile(language, glossary);
    const directory = join(root, language, "guides");
    let guideFiles: string[] = [];
    try {
      guideFiles = readdirSync(directory).filter((name) =>
        name.endsWith(".json"),
      );
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "ENOENT"
      ) {
        continue;
      }
      throw error;
    }
    for (const filename of guideFiles) {
      const guide = guideSources.get(basename(filename, ".json"));
      count += validateGuideFile(
        join(directory, filename),
        guide,
        language,
        glossary,
      );
    }
  }
  console.log(`Validated ${count} translation entr${count === 1 ? "y" : "ies"}.`);
}

try {
  run();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
