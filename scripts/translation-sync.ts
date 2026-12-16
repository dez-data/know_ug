import { getProtectionFailures } from "@/lib/translation/protect";
import { sourceHash } from "@/lib/translation/hash";
import type { TranslationEntry } from "@/lib/translation/types";
import type { TranslationTarget } from "./translation-data";

export type TranslationFreshness = "fresh" | "stale" | "missing";

export function getTranslationFreshness(
  english: string,
  entry: TranslationEntry | undefined,
): TranslationFreshness {
  if (!entry) {
    return "missing";
  }
  return entry.sourceHash === sourceHash(english) ? "fresh" : "stale";
}

export function planTranslationSync(
  targets: TranslationTarget[],
  getEntry: (target: TranslationTarget) => TranslationEntry | undefined,
): TranslationTarget[] {
  return targets.filter(
    (target) =>
      getTranslationFreshness(target.english, getEntry(target)) !== "fresh",
  );
}

export async function syncTranslationTargets(options: {
  targets: TranslationTarget[];
  getEntry: (target: TranslationTarget) => TranslationEntry | undefined;
  translate: (text: string) => Promise<string>;
  save: (target: TranslationTarget, entry: TranslationEntry) => void;
  translatedOn: string;
}): Promise<number> {
  const pending = planTranslationSync(options.targets, options.getEntry);
  for (const target of pending) {
    const translated = await options.translate(target.english);
    const failures = getProtectionFailures(target.english, translated);
    options.save(target, {
      text: failures.length > 0 ? target.english : translated,
      sourceHash: sourceHash(target.english),
      status: "machine",
      needsReview: true,
      translatedOn: options.translatedOn,
    });
  }
  return pending.length;
}
