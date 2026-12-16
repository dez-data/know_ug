import {
  getProtectionFailures,
} from "@/lib/translation/protect";
import type { Language } from "@/lib/languages";
import {
  findTarget,
  loadTranslationTargets,
  saveTranslationEntry,
  sourceHash,
  today,
  type TranslationTarget,
} from "./translation-data";
import { parseTranslationCsv } from "./translation-csv";

function parseOptions(args: string[]): {
  lang: Exclude<Language, "en">;
  file: string;
  reviewer: string;
} {
  const values = new Map<string, string>();
  for (let index = 0; index < args.length; index += 1) {
    const option = args[index];
    const value = args[index + 1];
    if (!option.startsWith("--") || !value || value.startsWith("--")) {
      throw new Error(`Invalid argument near "${option}".`);
    }
    values.set(option, value);
    index += 1;
  }
  const lang = values.get("--lang");
  const file = values.get("--file");
  const reviewer = values.get("--reviewer");
  if (lang !== "lug" && lang !== "nyn" && lang !== "ach") {
    throw new Error("--lang must be lug, nyn, or ach.");
  }
  if (!file) {
    throw new Error("--file is required.");
  }
  if (!reviewer?.trim()) {
    throw new Error("--reviewer must be a non-empty name.");
  }
  return { lang, file, reviewer: reviewer.trim() };
}

function validateImportedRows(
  rows: ReturnType<typeof parseTranslationCsv>,
  targets: TranslationTarget[],
): Array<{ target: TranslationTarget; translation: string }> {
  const seen = new Set<string>();
  return rows.map((row, index) => {
    const rowNumber = index + 2;
    if (seen.has(row.key)) {
      throw new Error(`CSV row ${rowNumber}: duplicate key "${row.key}".`);
    }
    seen.add(row.key);

    const target = findTarget(targets, row.key);
    if (row.english !== target.english) {
      throw new Error(
        `CSV row ${rowNumber} (${row.key}): English source does not match the current source.`,
      );
    }
    if (!row.translation.trim()) {
      throw new Error(`CSV row ${rowNumber} (${row.key}): translation is empty.`);
    }
    const failures = getProtectionFailures(target.english, row.translation);
    if (failures.length > 0) {
      throw new Error(
        `CSV row ${rowNumber} (${row.key}): ${failures.join(" ")}`,
      );
    }
    return { target, translation: row.translation };
  });
}

function run(): void {
  const options = parseOptions(process.argv.slice(2));
  const targets = loadTranslationTargets(options.lang);
  const rows = parseTranslationCsv(options.file);
  const validRows = validateImportedRows(rows, targets);
  const reviewedOn = today();

  for (const { target, translation } of validRows) {
    saveTranslationEntry(target, {
      text: translation,
      sourceHash: sourceHash(target.english),
      status: "reviewed",
      needsReview: false,
      translatedOn: reviewedOn,
      reviewedBy: options.reviewer,
      reviewedOn,
    });
  }
  console.log(`Imported ${validRows.length} reviewed row(s) for ${options.lang}.`);
}

try {
  run();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
