import { describe, expect, it, vi } from "vitest";
import { sourceHash } from "@/lib/translation/hash";
import { validateEntry } from "./validate-translations";

const staleEntry = {
  text: "Old text",
  sourceHash: sourceHash("Previous source"),
  status: "machine" as const,
  needsReview: true,
  translatedOn: "2026-12-15",
};

describe("translation validation freshness rules", () => {
  it("warns but does not fail for stale UI strings", () => {
    const warning = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      expect(
        validateEntry(
          staleEntry,
          "Current source",
          "ui.json",
          "some.key",
          "lug",
          {},
          "warn",
        ),
      ).toBeUndefined();
      expect(warning).toHaveBeenCalledWith(
        expect.stringContaining("sourceHash does not match"),
      );
    } finally {
      warning.mockRestore();
    }
  });

  it("fails for stale verified guide items", () => {
    expect(() =>
      validateEntry(
        staleEntry,
        "Current source",
        "guide.json",
        "sections.bring.0",
        "lug",
        {},
        "fail",
      ),
    ).toThrow("sourceHash does not match the current English source.");
  });
});
