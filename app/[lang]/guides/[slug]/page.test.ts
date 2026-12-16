import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/content/guides/apply-national-id.json", async (importOriginal) => {
  const original =
    await importOriginal<
      typeof import("@/content/guides/apply-national-id.json")
    >();
  return { default: { ...original, listed: false } };
});

vi.mock("@/components/language-tiles", () => ({
  LanguageTiles: () => null,
}));

import HomePage from "@/app/[lang]/page";
import GuidesPage from "@/app/[lang]/guides/page";
import GuidePage, {
  dynamicParams,
  generateStaticParams,
} from "@/app/[lang]/guides/[slug]/page";
import {
  getAdjacentGuides,
  getAllGuides,
  getAllGuidesIncludingUnlisted,
  getGuide,
} from "@/lib/guides";

const languages = ["en", "lug", "nyn", "ach"] as const;
const hiddenGuideSlug = "apply-national-id";

async function renderPage(
  page: (props: { params: Promise<{ lang: "en" | "lug" | "nyn" | "ach" }> }) =>
    Promise<React.ReactElement>,
  lang: (typeof languages)[number],
): Promise<string> {
  return renderToStaticMarkup(
    await page({ params: Promise.resolve({ lang }) }),
  );
}

describe("unlisted guides", () => {
  it("keeps all public guide getters and static params listed-only", () => {
    expect(
      getAllGuidesIncludingUnlisted().find(
        (guide) => guide.slug === hiddenGuideSlug,
      )?.listed,
    ).toBe(false);
    expect(getAllGuides().map((guide) => guide.slug)).toEqual([
      "apply-passport",
      "register-business-name",
      "prepare-office-visit",
      "read-in-your-language",
    ]);
    expect(getGuide(hiddenGuideSlug)).toBeUndefined();
    expect(
      getAdjacentGuides("apply-passport").previous?.slug,
    ).not.toBe(hiddenGuideSlug);
    expect(generateStaticParams().map(({ slug }) => slug)).not.toContain(
      hiddenGuideSlug,
    );
    expect(dynamicParams).toBe(false);
  });

  it("omits unlisted guides from the home and guides index in every language", async () => {
    for (const lang of languages) {
      const home = await renderPage(HomePage, lang);
      const index = await renderPage(GuidesPage, lang);
      expect(home).not.toContain(hiddenGuideSlug);
      expect(index).not.toContain(hiddenGuideSlug);
      expect(home).not.toContain("Apply for a National ID");
      expect(index).not.toContain("Apply for a National ID");
    }
  });

  it("does not link to an unlisted guide from adjacent navigation", async () => {
    for (const lang of languages) {
      const markup = renderToStaticMarkup(
        await GuidePage({
          params: Promise.resolve({ lang, slug: "apply-passport" }),
        }),
      );
      expect(markup).not.toContain(hiddenGuideSlug);
      expect(markup).not.toContain("Previous guide");
    }
  });

  it.each(languages)(
    "shows a correction issue link with the guide slug in the URL for %s",
    async (lang) => {
      const markup = renderToStaticMarkup(
        await GuidePage({
          params: Promise.resolve({ lang, slug: "apply-passport" }),
        }),
      );

      expect(markup).toContain("Report a mistake");
      expect(markup.indexOf("guide-report")).toBeGreaterThan(
        markup.indexOf("guide-detail-list"),
      );
      expect(markup).toContain(
        "template=guide-correction.yml&amp;title=Guide+correction%3A+apply-passport",
      );
      expect(markup).toContain("Guide+slug%3A+apply-passport");
    },
  );

  it("returns not found for an unlisted guide in every language", async () => {
    for (const lang of languages) {
      await expect(
        GuidePage({
          params: Promise.resolve({ lang, slug: hiddenGuideSlug }),
        }),
      ).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
    }
  });
});
