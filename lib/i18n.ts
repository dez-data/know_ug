import "server-only";

import { readFileSync } from "node:fs";
import { join } from "node:path";
import english from "@/content/ui/en.json";
import type { TranslationEntry } from "@/lib/translation/types";
import type { Language } from "@/lib/languages";
import { formatTemplate } from "@/lib/format-template";
import { sourceHash } from "@/lib/translation/hash";

export type TranslationKey = keyof typeof english;
export type TranslationReport = {
  fellBackToEnglish: boolean;
  hasMachineOnly: boolean;
};

export type TranslationScope = {
  t: (
    key: TranslationKey,
    vars?: Record<string, string | number>,
  ) => string;
  report: TranslationReport;
};

const sharedKeys: TranslationKey[] = [
  "demo.notice",
  "skip",
  "nav.guides",
  "nav.covers",
  "nav.ask",
  "nav.menu.open",
  "nav.menu.close",
  "lang.group",
  "lang.changed",
  "footer.slogan",
  "ai.translated",
];

const uiTranslationCache = new Map<
  Language,
  Partial<Record<TranslationKey, TranslationEntry>>
>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readTranslationFile(path: string): unknown {
  try {
    return JSON.parse(readFileSync(path, "utf8")) as unknown;
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return {};
    }
    throw error;
  }
}

function parseUiTranslations(
  language: Language,
): Partial<Record<TranslationKey, TranslationEntry>> {
  const cached = uiTranslationCache.get(language);
  if (cached) {
    return cached;
  }

  const path = join(
    process.cwd(),
    "content",
    "translations",
    language,
    "ui.json",
  );
  const value = readTranslationFile(path);
  if (!isRecord(value)) {
    throw new Error(`${path}: expected an object of translation entries.`);
  }

  const entries: Partial<Record<TranslationKey, TranslationEntry>> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (!(key in english)) {
      throw new Error(`${path}: unknown English translation key "${key}".`);
    }
    if (
      !isRecord(entry) ||
      typeof entry.text !== "string" ||
      typeof entry.sourceHash !== "string" ||
      (entry.status !== "machine" && entry.status !== "edited" && entry.status !== "reviewed") ||
      typeof entry.needsReview !== "boolean" ||
      typeof entry.translatedOn !== "string" ||
      (entry.reviewedOn !== undefined && typeof entry.reviewedOn !== "string")
    ) {
      throw new Error(`${path}: invalid translation entry for "${key}".`);
    }
    entries[key as TranslationKey] = entry as TranslationEntry;
  }

  uiTranslationCache.set(language, entries);
  return entries;
}

export function createTranslationReport(): TranslationReport {
  return { fellBackToEnglish: false, hasMachineOnly: false };
}

export function t(
  language: Language,
  key: TranslationKey,
  vars: Record<string, string | number> = {},
  report?: TranslationReport,
): string {
  const source = english[key];
  if (language === "en") {
    return formatTemplate(source, vars);
  }

  const entry = parseUiTranslations(language)[key];
  if (
    !entry ||
    entry.status === "edited" ||
    entry.needsReview ||
    entry.sourceHash !== sourceHash(source)
  ) {
    if (report) {
      report.fellBackToEnglish = true;
    }
    return formatTemplate(source, vars);
  }

  if (entry.status === "machine" && report) {
    report.hasMachineOnly = true;
  }

  return formatTemplate(entry.text, vars);
}

export function createTranslationScope(
  language: Language,
  keys: TranslationKey[] = [],
): TranslationScope {
  const report = createTranslationReport();
  const uniqueKeys = new Set([...sharedKeys, ...keys]);

  for (const key of uniqueKeys) {
    t(language, key, {}, report);
  }

  return {
    t: (key, vars = {}) => t(language, key, vars, report),
    report,
  };
}

export function getTranslationEntryFile(
  language: Language,
  relativePath: string,
): unknown {
  return readTranslationFile(
    join(process.cwd(), "content", "translations", language, relativePath),
  );
}
