import { describe, expect, it } from "vitest";
import {
  buildKnowledgeBases,
  type TranslationCatalog,
} from "./build-kb";
import { guideSectionKeys, type GuideSectionKey } from "@/lib/guide-sections";
import type { Guide, GuideSection } from "@/lib/guides";
import { languages, type Language } from "@/lib/languages";
import { sourceHash } from "@/lib/translation/hash";

function section(
  status: GuideSection["status"],
  items: string[],
): GuideSection {
  return {
    status,
    items,
    sources:
      status === "verified"
        ? [
            {
              label: "Official test source",
              url: "https://www.nira.go.ug/",
              type: "official",
              accessed: "2026-12-15",
            },
          ]
        : [],
    lastVerified: status === "verified" ? "2026-12-15" : null,
    verifiedBy: status === "verified" ? "@guide-test" : null,
    reviewDueDate: status === "verified" ? "2027-03-15" : null,
  };
}

function guide(
  slug: string,
  listed: boolean,
  sections: Partial<Record<GuideSectionKey, GuideSection>>,
): Guide & { draft: { sections: Record<string, { items: string[] }> } } {
  return {
    slug,
    listed,
    updatedOn: "2026-12-15",
    kind: "process",
    title: `Title ${slug}`,
    agency: "NIRA",
    category: "Identity",
    summary: `Summary ${slug}`,
    readMinutes: 2,
    sections: Object.fromEntries(
      guideSectionKeys.map((key) => [
        key,
        sections[key] ?? section("unverified", []),
      ]),
    ) as Guide["sections"],
    draft: {
      sections: {
        where: { items: ["DRAFT MUST NOT APPEAR"] },
      },
    },
  };
}

function translation(text: string, english: string, stale = false) {
  return {
    text,
    sourceHash: sourceHash(stale ? `${english} old` : english),
    status: "reviewed",
    needsReview: false,
    translatedOn: "2026-12-15",
    reviewedBy: "@reviewer",
    reviewedOn: "2026-12-15",
  };
}

function catalogs(
  overrides: Partial<Record<Language, TranslationCatalog>> = {},
): Record<Language, TranslationCatalog> {
  return Object.fromEntries(
    languages.map((language) => [
      language,
      overrides[language] ?? { ui: {}, guides: {} },
    ]),
  ) as Record<Language, TranslationCatalog>;
}

describe("knowledge base builder", () => {
  it("includes only listed verified content and falls back from stale or missing text", () => {
    const listed = guide("listed-guide", true, {
      bring: section("verified", ["Fresh English item"]),
      fees: section("verified", ["Stale English item"]),
      time: section("verified", ["Missing English item"]),
    });
    const unlisted = guide("unlisted-guide", false, {
      bring: section("verified", ["Unlisted verified item"]),
    });
    const lugCatalog: TranslationCatalog = {
      ui: {
        "six.bring": translation("Luganda bring heading", "What to bring"),
        "six.fees": translation("Luganda fees heading", "Fees"),
        "six.time": translation("Luganda time heading", "How long it takes"),
      },
      guides: {
        "listed-guide": {
          title: translation("Luganda title", "Title listed-guide"),
          sections: {
            bring: {
              "0": translation("Fresh Luganda item", "Fresh English item"),
            },
            fees: {
              "0": translation(
                "STALE TRANSLATION MUST NOT APPEAR",
                "Stale English item",
                true,
              ),
            },
          },
        },
        "unlisted-guide": {
          sections: {
            bring: { "0": translation("Unlisted translated item", "Unlisted verified item") },
          },
        },
      },
    };
    const bases = buildKnowledgeBases(
      [listed, unlisted],
      catalogs({ lug: lugCatalog }),
      "2026-12-16T00:00:00.000Z",
    );
    const lugChunks = bases.lug.chunks;
    const bring = lugChunks.find((chunk) => chunk.id === "listed-guide:bring");
    const fees = lugChunks.find((chunk) => chunk.id === "listed-guide:fees");
    const time = lugChunks.find((chunk) => chunk.id === "listed-guide:time");

    expect(lugChunks.map((chunk) => chunk.id)).toEqual([
      "listed-guide:overview",
      "listed-guide:bring",
      "listed-guide:fees",
      "listed-guide:time",
    ]);
    expect(bring).toMatchObject({
      heading: "Luganda bring heading",
      items: ["Fresh Luganda item"],
      lang: "lug",
    });
    expect(fees).toMatchObject({
      heading: "Fees",
      items: ["Stale English item"],
      lang: "en",
    });
    expect(time).toMatchObject({
      heading: "How long it takes",
      items: ["Missing English item"],
      lang: "en",
    });
    expect(JSON.stringify(lugChunks)).not.toContain("STALE TRANSLATION MUST NOT APPEAR");
    expect(JSON.stringify(lugChunks)).not.toContain("DRAFT MUST NOT APPEAR");
    expect(JSON.stringify(lugChunks)).not.toContain("Unlisted");
    expect(bases.lug.coverage["listed-guide"].title).toBe("Luganda title");
    expect(bases.lug.coverage["listed-guide"].sections.where).toEqual({
      status: "unverified",
    });
    expect(bases.lug.coverage["unlisted-guide"]).toBeUndefined();
  });

  it("produces empty real-data corpora and complete unverified coverage", () => {
    for (const language of languages) {
      const base = buildKnowledgeBases(
        [],
        catalogs(),
        "2026-12-16T00:00:00.000Z",
      )[language];
      expect(base.chunks).toEqual([]);
      expect(base.coverage).toEqual({});
    }
  });
});
