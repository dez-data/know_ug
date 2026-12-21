import "server-only";

import { readFileSync } from "node:fs";
import { join } from "node:path";
import english from "@/content/ui/en.json";
import type { TranslationEntry } from "@/lib/translation/types";
import type { Language } from "@/lib/languages";
import { formatTemplate } from "@/lib/format-template";
import { sourceHash } from "@/lib/translation/hash";
import { getUntranslatedAllowed } from "@/lib/config-loaders";
import { isTranslatableString } from "@/lib/translation-notices";

export type TranslationKey = keyof typeof english;
export type TranslationReport = {
  fellBackToEnglish: boolean;
  hasMachineOnly: boolean;
  missingKeys: string[];
  staleKeys: string[];
  machineKeys: string[];
  editedKeys: string[];
};

export type TranslationScope = {
  t: (
    key: TranslationKey,
    vars?: Record<string, string | number>,
  ) => string;
  report: TranslationReport;
};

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
  return {
    fellBackToEnglish: false,
    hasMachineOnly: false,
    missingKeys: [],
    staleKeys: [],
    machineKeys: [],
    editedKeys: [],
  };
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
  if (
    !isTranslatableString(key, source, getUntranslatedAllowed())
  ) {
    return formatTemplate(source, vars);
  }

  const entry = parseUiTranslations(language)[key];
  if (!entry) {
    if (report) {
      report.fellBackToEnglish = true;
      report.missingKeys.push(key);
    }
    return formatTemplate(source, vars);
  }
  if (entry.sourceHash !== sourceHash(source)) {
    if (report) {
      report.fellBackToEnglish = true;
      report.staleKeys.push(key);
    }
    return formatTemplate(source, vars);
  }
  if (
    entry.status !== "machine" &&
    entry.status !== "edited" &&
    entry.status !== "reviewed"
  ) {
    if (report) {
      report.fellBackToEnglish = true;
      report.missingKeys.push(key);
    }
    return formatTemplate(source, vars);
  }

  if ((entry.status === "machine" || entry.status === "edited") && report) {
    report.hasMachineOnly = true;
    if (entry.status === "machine") report.machineKeys.push(key);
    if (entry.status === "edited") report.editedKeys.push(key);
  }

  return formatTemplate(entry.text, vars);
}

export function createTranslationScope(
  language: Language,
  keys: TranslationKey[] = [],
): TranslationScope {
  const report = createTranslationReport();
  void keys;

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
