import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PrivacyPage, { generateMetadata } from "@/app/[lang]/privacy/page";

const languages = ["en", "lug", "nyn", "ach"] as const;

describe("static privacy page", () => {
  it.each(languages)("renders English copy or fallback for %s", async (lang) => {
    const markup = renderToStaticMarkup(
      await PrivacyPage({ params: Promise.resolve({ lang }) }),
    );

    expect(markup).toContain("<h1>Privacy</h1>");
    expect(markup).toContain(
      "know_uganda does not ask for your name or any personal details, and does not use advertising cookies.",
    );
    expect(markup).toContain(
      "Crane does not save your questions or its answers.",
    );
    expect(markup).toContain(
      "We keep only counts, such as how many questions were asked, to keep the service running and to prevent misuse.",
    );
  });

  it("keeps the privacy page out of search results", async () => {
    const metadata = await generateMetadata({
      params: Promise.resolve({ lang: "en" }),
    });

    expect(metadata.robots).toMatchObject({ index: false, follow: true });
  });
});
