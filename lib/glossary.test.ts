import { describe, expect, it } from "vitest";
import { glossaryWarnings, loadGlossary } from "@/lib/glossary";

describe("glossary", () => {
  it("loads and validates glossary targets", () => {
    expect(() => loadGlossary({ guide: { lug: "omul", nyn: "" } })).toThrow(
      "must have lug, nyn and ach",
    );
  });
  it("returns warnings for English terms missing a filled target", () => {
    const glossary = loadGlossary({ guide: { lug: "omulamuzi", nyn: "", ach: "" } });
    expect(glossaryWarnings("Open the guide", "Ggulawo", "lug", glossary)).toEqual([
      'Glossary WARNING: "guide" should use "omulamuzi".',
    ]);
  });
});
