import { describe, expect, it, vi } from "vitest";
import { sourceHash } from "@/lib/translation/hash";
import type { TranslationEntry } from "@/lib/translation/types";
import type { TranslationTarget } from "./translation-data";
import {
  getTranslationFreshness,
  planTranslationSync,
  syncTranslationTargets,
} from "./translation-sync";

function target(key: string, english: string): TranslationTarget {
  return {
    key,
    english,
    file: `translations/${key}.json`,
    kind: "ui",
    field: key,
  };
}

function entry(
  text: string,
  english: string,
  status: TranslationEntry["status"] = "reviewed",
): TranslationEntry {
  return {
    text,
    sourceHash: sourceHash(english),
    status,
    needsReview: false,
    translatedOn: "2026-01-01",
    reviewedBy: "reviewer",
    reviewedOn: "2026-01-02",
  };
}

describe("translation freshness and sync", () => {
  it("distinguishes fresh, stale, and missing entries", () => {
    expect(getTranslationFreshness("Current", entry("translated", "Current"))).toBe(
      "fresh",
    );
    expect(getTranslationFreshness("Changed", entry("translated", "Previous"))).toBe(
      "stale",
    );
    expect(getTranslationFreshness("Current", undefined)).toBe("missing");
  });

  it("resyncs stale reviewed entries as machine and clears review metadata", async () => {
    const staleTarget = target("example", "Changed");
    const oldEntry = entry("old reviewed text", "Previous");
    const saved = vi.fn();
    const translated = vi.fn(async () => "new translation");

    await syncTranslationTargets({
      targets: [staleTarget],
      getEntry: () => oldEntry,
      translate: translated,
      save: saved,
      translatedOn: "2026-12-16",
    });

    expect(translated).toHaveBeenCalledTimes(1);
    expect(saved).toHaveBeenCalledWith(
      staleTarget,
      expect.objectContaining({
        text: "new translation",
        sourceHash: sourceHash("Changed"),
        status: "machine",
        needsReview: true,
        translatedOn: "2026-12-16",
      }),
    );
    expect(saved.mock.calls[0][1]).not.toHaveProperty("reviewedBy");
    expect(saved.mock.calls[0][1]).not.toHaveProperty("reviewedOn");
  });

  it("leaves fresh reviewed entries untouched and requests once per stale or missing target", async () => {
    const targets = [
      target("fresh", "Fresh source"),
      target("stale", "Updated source"),
      target("missing-a", "Missing source A"),
      target("missing-b", "Missing source B"),
    ];
    const existing = new Map<string, TranslationEntry>([
      ["fresh", entry("reviewed", "Fresh source")],
      ["stale", entry("old", "Old source")],
    ]);
    const freshEntry = existing.get("fresh");
    const translated = vi.fn(async (text: string) => `translated: ${text}`);
    const saved = vi.fn();

    expect(
      planTranslationSync(targets, (item) => existing.get(item.key)),
    ).toHaveLength(3);
    await syncTranslationTargets({
      targets,
      getEntry: (item) => existing.get(item.key),
      translate: translated,
      save: saved,
      translatedOn: "2026-12-16",
    });

    expect(translated).toHaveBeenCalledTimes(3);
    expect(saved).toHaveBeenCalledTimes(3);
    expect(existing.get("fresh")).toBe(freshEntry);
  });
});
