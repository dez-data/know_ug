import { describe, expect, it } from "vitest";
import { getAllGuidesIncludingUnlisted } from "@/lib/guides";
import { loadTranslationTargets } from "@/scripts/translation-data";

describe("import example isolation", () => {
  it("does not enter guide loaders or translation targets", () => {
    expect(
      getAllGuidesIncludingUnlisted().some(
        (guide) => guide.slug === "example-widget-licence",
      ),
    ).toBe(false);
    expect(
      loadTranslationTargets("en", "guides").some((target) =>
        target.key.includes("example-widget-licence"),
      ),
    ).toBe(false);
  });
});
