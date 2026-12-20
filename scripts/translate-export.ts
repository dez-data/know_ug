import { join } from "node:path";
import type { Language } from "@/lib/languages";
import {
  getExistingEntry,
  loadTranslationTargets,
} from "./translation-data";
import { writeTranslationCsv, type TranslationCsvRow } from "./translation-csv";

function parseOptions(args: string[]): { lang: Exclude<Language, "en">; all: boolean } {
  let lang: string | undefined;
  let all = false;
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === "--all") {
      all = true;
    } else if (args[index] === "--lang") {
      lang = args[index + 1];
      index += 1;
    } else {
      throw new Error(`Unexpected argument "${args[index]}".`);
    }
  }
  if (lang !== "lug" && lang !== "nyn" && lang !== "ach") {
    throw new Error("--lang must be lug, nyn, or ach.");
  }
  return { lang, all };
}

function run(): void {
  const options = parseOptions(process.argv.slice(2));
  const targets = loadTranslationTargets(options.lang);
  const rows: TranslationCsvRow[] = [];

  for (const target of targets) {
    const entry = getExistingEntry(target);
    if (
      !entry ||
      (!options.all && entry.status !== "machine" && entry.status !== "edited" && !entry.needsReview)
    ) {
      continue;
    }
    rows.push({
      key: target.key,
      english: target.english,
      translation: entry.text,
      status: entry.status,
      notes: entry.needsReview ? "Needs native-speaker review." : "",
    });
  }

  const output = join(
    process.cwd(),
    "content",
    "translations",
    "export",
    `${options.lang}.csv`,
  );
  writeTranslationCsv(output, rows);
  console.log(`Exported ${rows.length} row(s) to ${output}.`);
}

try {
  run();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
