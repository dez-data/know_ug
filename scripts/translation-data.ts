import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join } from "node:path";
import englishUi from "@/content/ui/en.json";
import { guideSectionKeys } from "@/lib/guide-sections";
import type { Language } from "@/lib/languages";
import { sourceHash as hashSource } from "@/lib/translation/hash";
import type { TranslationEntry } from "@/lib/translation/types";
export { hashSource as sourceHash };

export type TranslationTarget =
  | {
      key: string;
      english: string;
      file: string;
      kind: "ui";
      field: string;
    }
  | {
      key: string;
      english: string;
      file: string;
      kind: "guide";
      slug: string;
      field: "title" | "summary" | "agency" | "category";
    }
  | {
      key: string;
      english: string;
      file: string;
      kind: "guide-item";
      slug: string;
      section: string;
      index: number;
    };

type GuideTranslationSource = {
  slug: string;
  listed: boolean;
  title: string;
  summary: string;
  agency: string;
  category: string;
  sections: Record<
    string,
    {
      status: string;
      items: string[];
    }
  >;
};

const translationsRoot = join(process.cwd(), "content", "translations");

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function readJson(path: string): unknown {
  if (!existsSync(path)) {
    return {};
  }
  return JSON.parse(readFileSync(path, "utf8")) as unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function loadTranslationTargets(
  language: Language,
  only?: "ui" | "guides",
): TranslationTarget[] {
  const targets: TranslationTarget[] = [];

  if (!only || only === "ui") {
    for (const [field, english] of Object.entries(englishUi)) {
      targets.push({
        key: `ui:${field}`,
        english,
        file: join(translationsRoot, language, "ui.json"),
        kind: "ui",
        field,
      });
    }
  }

  if (!only || only === "guides") {
    const sourceDirectory = join(process.cwd(), "content", "guides");
    const filenames = readdirSync(sourceDirectory).sort().filter((name) =>
      name.endsWith(".json"),
    );
    for (const filename of filenames) {
      const sourcePath = join(sourceDirectory, filename);
      const source = JSON.parse(readFileSync(sourcePath, "utf8")) as GuideTranslationSource;
      const slug = basename(filename, ".json");
      if (source.slug !== slug) {
        throw new Error(`${sourcePath}: guide slug does not match its filename.`);
      }
      if (!source.listed) {
        continue;
      }
      const file = join(translationsRoot, language, "guides", `${slug}.json`);

      for (const field of ["title", "summary", "agency", "category"] as const) {
        targets.push({
          key: `guide:${slug}:${field}`,
          english: source[field],
          file,
          kind: "guide",
          slug,
          field,
        });
      }

      for (const sectionKey of guideSectionKeys) {
        const section = source.sections[sectionKey];
        if (section.status !== "verified") {
          continue;
        }
        section.items.forEach((english, index) => {
          targets.push({
            key: `guide:${slug}:sections:${sectionKey}:${index}`,
            english,
            file,
            kind: "guide-item",
            slug,
            section: sectionKey,
            index,
          });
        });
      }
    }
  }

  return targets;
}

export function findTarget(
  targets: TranslationTarget[],
  key: string,
): TranslationTarget {
  const target = targets.find((item) => item.key === key);
  if (!target) {
    throw new Error(`Unknown translation key "${key}".`);
  }
  return target;
}

function readTargetFile(file: string): Record<string, unknown> {
  const value = readJson(file);
  if (!isRecord(value)) {
    throw new Error(`${file}: expected a JSON object.`);
  }
  return value;
}

function getTargetEntry(
  target: TranslationTarget,
  data: Record<string, unknown>,
): TranslationEntry | undefined {
  if (target.kind === "ui") {
    const entry = data[target.field];
    return parseTargetEntry(entry, target.key);
  }

  const fields = data[target.kind === "guide" ? target.field : "sections"];
  if (target.kind === "guide") {
    return parseTargetEntry(fields, target.key);
  }

  if (!isRecord(fields)) {
    return undefined;
  }
  const section = fields[target.section];
  if (!isRecord(section)) {
    return undefined;
  }
  const entry = section[String(target.index)];
  return parseTargetEntry(entry, target.key);
}

function parseTargetEntry(
  value: unknown,
  key: string,
): TranslationEntry | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (!isTranslationEntry(value)) {
    throw new Error(`Invalid translation entry "${key}".`);
  }
  return value;
}

const fileCache = new Map<string, Record<string, unknown>>();

function getCachedFile(file: string): Record<string, unknown> {
  const cached = fileCache.get(file);
  if (cached) {
    return cached;
  }
  const data = readTargetFile(file);
  fileCache.set(file, data);
  return data;
}

export function getExistingEntry(
  target: TranslationTarget,
): TranslationEntry | undefined {
  return getTargetEntry(target, getCachedFile(target.file));
}

export function saveTranslationEntry(
  target: TranslationTarget,
  entry: TranslationEntry,
): void {
  const data = getCachedFile(target.file);
  if (target.kind === "ui") {
    data[target.field] = entry;
  } else if (target.kind === "guide") {
    data[target.field] = entry;
  } else {
    let sections: Record<string, unknown>;
    if (isRecord(data.sections)) {
      sections = data.sections;
    } else {
      sections = {};
      data.sections = sections;
    }
    let section: Record<string, unknown>;
    if (isRecord(sections[target.section])) {
      section = sections[target.section] as Record<string, unknown>;
    } else {
      section = {};
      sections[target.section] = section;
    }
    section[String(target.index)] = entry;
  }

  mkdirSync(dirname(target.file), { recursive: true });
  const temporaryPath = `${target.file}.${process.pid}.tmp`;
  writeFileSync(temporaryPath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  renameSync(temporaryPath, target.file);
}

export function removeTranslationEntry(target: TranslationTarget): void {
  const data = getCachedFile(target.file);
  if (target.kind === "ui" || target.kind === "guide") {
    delete data[target.field];
  } else {
    const sections = data.sections;
    if (isRecord(sections)) {
      const section = sections[target.section];
      if (isRecord(section)) {
        delete section[String(target.index)];
        if (Object.keys(section).length === 0) {
          delete sections[target.section];
        }
      }
      if (Object.keys(sections).length === 0) {
        delete data.sections;
      }
    }
  }
  mkdirSync(dirname(target.file), { recursive: true });
  const temporaryPath = `${target.file}.${process.pid}.tmp`;
  writeFileSync(temporaryPath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  renameSync(temporaryPath, target.file);
}

export function isTranslationEntry(value: unknown): value is TranslationEntry {
  return (
    isRecord(value) &&
    typeof value.text === "string" &&
    typeof value.sourceHash === "string" &&
    (value.status === "machine" || value.status === "edited" || value.status === "reviewed") &&
    typeof value.needsReview === "boolean" &&
    typeof value.translatedOn === "string" &&
    (value.editedBy === undefined || typeof value.editedBy === "string") &&
    (value.editedOn === undefined || typeof value.editedOn === "string") &&
    (value.reviewedBy === undefined || typeof value.reviewedBy === "string") &&
    (value.reviewedOn === undefined || typeof value.reviewedOn === "string")
  );
}

export function getEnglishUiText(key: string): string | undefined {
  return Object.hasOwn(englishUi, key)
    ? englishUi[key as keyof typeof englishUi]
    : undefined;
}

export function clearTranslationFileCache(): void {
  fileCache.clear();
}
