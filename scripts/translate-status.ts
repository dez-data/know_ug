import { languages } from "@/lib/languages";
import {
  getExistingEntry,
  loadTranslationTargets,
} from "./translation-data";
import { getTranslationFreshness } from "./translation-sync";

function run(): void {
  for (const language of languages) {
    if (language === "en") {
      continue;
    }
    const targets = loadTranslationTargets(language);
    const counts = {
      ui: { fresh: 0, stale: 0, missing: 0, machine: 0, edited: 0, reviewed: 0 },
      guides: { fresh: 0, stale: 0, missing: 0, machine: 0, edited: 0, reviewed: 0 },
    };
    for (const target of targets) {
      const entry = getExistingEntry(target);
      const group = target.kind === "ui" ? counts.ui : counts.guides;
      group[getTranslationFreshness(target.english, entry)] += 1;
      if (entry) {
        group[entry.status] += 1;
      }
    }
    console.log(`${language}:`);
    console.log(`  ui: ${formatCounts(counts.ui)}`);
    console.log(`  guides: ${formatCounts(counts.guides)}`);
  }
}

type Counts = {
  fresh: number;
  stale: number;
  missing: number;
  machine: number;
  edited: number;
  reviewed: number;
};

function formatCounts(counts: Counts): string {
  return `fresh ${counts.fresh}, stale ${counts.stale}, missing ${counts.missing}, machine ${counts.machine}, edited ${counts.edited}, reviewed ${counts.reviewed}`;
}

try {
  run();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
