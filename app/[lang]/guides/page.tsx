import type { Metadata } from "next";
import { getAllGuides, getGuideStatus } from "@/lib/guides";
import { GuideRow } from "@/components/home-components";
import { getLocalizedMetadata } from "@/lib/metadata";
import type { Language } from "@/lib/languages";
import { t } from "@/lib/i18n";

type GuidesPageProps = {
  params: Promise<{ lang: Language }>;
};

export async function generateMetadata({
  params,
}: GuidesPageProps): Promise<Metadata> {
  const { lang } = await params;
  const guides = getAllGuides();
  const allUnverified = guides.every(
    (guide) => getGuideStatus(guide) === "unverified",
  );

  return getLocalizedMetadata(lang, "/guides", {
    title: t(lang, "guides.index.title"),
    description: t(
      lang,
      allUnverified
        ? "guides.index.intro.allUnverified"
        : "guides.index.intro.someVerified",
    ),
  });
}

export default async function GuidesPage({ params }: GuidesPageProps) {
  const { lang } = await params;
  const guides = getAllGuides();
  const allUnverified = guides.every(
    (guide) => getGuideStatus(guide) === "unverified",
  );

  return (
    <section className="guides-index">
      <div className="guides-index-inner">
        <header className="guides-index-header">
          <h1>{t(lang, "guides.index.title")}</h1>
          <p>
            {allUnverified
              ? t(lang, "guides.index.intro.allUnverified")
              : t(lang, "guides.index.intro.someVerified")}
          </p>
        </header>
        <div className="guide-list">
          {guides.map((guide) => (
            <GuideRow guide={guide} key={guide.slug} lang={lang} showStatus />
          ))}
        </div>
      </div>
    </section>
  );
}
