import { sourceHash } from "./hash";
import type { TranslationEntry } from "./types";

export type TranslationStatus = "missing" | "machine" | "edited" | "reviewed" | "stale";

export function effectiveTranslationStatus(
  entry: TranslationEntry | undefined,
  english: string,
): TranslationStatus {
  if (!entry) return "missing";
  if (entry.sourceHash !== sourceHash(english)) return "stale";
  return entry.status;
}

export function isReviewed(status: TranslationStatus): boolean {
  return status === "reviewed";
}

export function reviewedResetForEnglishChange(
  status: "machine" | "edited" | "reviewed",
): "machine" {
  void status;
  return "machine";
}
