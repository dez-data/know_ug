import { describe, expect, it } from "vitest";
import english from "@/content/ui/en.json";
import { composeCraneResponse } from "@/lib/crane/compose";
import { getGuide } from "@/lib/guides";
import type { Guide } from "@/lib/guides";

const baseGuide = getGuide("apply-national-id");
if (!baseGuide) {
  throw new Error("Missing test fixture base guide.");
}

const verifiedGuide: Guide = {
  ...baseGuide,
  sections: {
    ...baseGuide.sections,
    bring: {
      status: "verified",
      items: ["Fixture document one", "Fixture document two"],
      sources: [
        {
          label: "Fixture official source",
          url: "https://example.org/official",
          type: "official",
          accessed: "2026-12-01",
        },
      ],
      lastVerified: "2026-12-01",
      verifiedBy: "Test reviewer",
      reviewDueDate: "2027-03-01",
    },
  },
};

const strings = english as Record<string, string>;

describe("composeCraneResponse", () => {
  it("uses only the section template, guide title, verified items, and source data", () => {
    const response = composeCraneResponse({
      guide: verifiedGuide,
      section: "bring",
      lang: "en",
      strings,
    });

    expect(response.kind).toBe("answer");
    expect(response.text).toBe(
      "From the guide “Apply for a National ID”, here is what to bring:",
    );
    expect(response.items).toEqual([
      "Fixture document one",
      "Fixture document two",
    ]);
    expect(response.sources).toEqual([
      {
        slug: "apply-national-id",
        title: "Apply for a National ID",
        status: "partial",
        lastVerified: "2026-12-01",
      },
    ]);
  });

  it("does not return items for an unverified section", () => {
    const response = composeCraneResponse({
      guide: verifiedGuide,
      section: "fees",
      lang: "en",
      strings,
    });

    expect(response.kind).toBe("unverified");
    expect(response.items).toBeUndefined();
    expect(response.text).toContain("the fees yet");
    expect(response.suggestedQuestions).toHaveLength(3);
  });

  it("falls back to English title and items independently", () => {
    const response = composeCraneResponse({
      guide: verifiedGuide,
      section: "bring",
      lang: "lug",
      strings,
      translatedTitle: "Saba National ID",
      translatedItems: ["Ekintu ekisooka"],
    });

    expect(response.text).toContain("Saba National ID");
    expect(response.items).toEqual([
      "Ekintu ekisooka",
      "Fixture document two",
    ]);

    const englishFallback = composeCraneResponse({
      guide: verifiedGuide,
      section: "bring",
      lang: "lug",
      strings,
    });
    expect(englishFallback.text).toContain("Apply for a National ID");
    expect(englishFallback.items).toEqual(verifiedGuide.sections.bring.items);
  });
});
