import type { Metadata } from "next";
import { getAllGuides, getGuideStatus } from "@/lib/guides";
import { GuideRow, getGuideStatusLabel } from "@/components/home-components";
import { getLocalizedMetadata } from "@/lib/metadata";
import type { Language } from "@/lib/languages";
import { createTranslationScope } from "@/lib/i18n";
import { localizeGuide } from "@/lib/guide-localization";
import { TranslationNotice } from "@/components/translation-notice";

type GuidesPageProps = {
  params: Promise<{ lang: Language }>;
};

function isAllUnverified() {
  return getAllGuides().every(
    (guide) => getGuideStatus(guide) === "unverified",
  );
}

export async function generateMetadata({
  params,
}: GuidesPageProps): Promise<Metadata> {
  const { lang } = await params;
  const { t: translate } = createTranslationScope(lang);
  const allUnverified = isAllUnverified();

  return getLocalizedMetadata(lang, "/guides", {
    title: translate("guides.index.title"),
    description: translate(
      allUnverified
        ? "guides.index.intro.allUnverified"
        : "guides.index.intro.someVerified",
    ),
  });
}

export default async function GuidesPage({ params }: GuidesPageProps) {
  const { lang } = await params;
  const scope = createTranslationScope(lang);
  const { t: translate } = scope;
  const allUnverified = isAllUnverified();
  const guides = getAllGuides().map((guide) =>
    localizeGuide(guide, lang, scope.report, {
      includeVerifiedItems: false,
    }),
  );
  const rows = guides.map((guide) => ({
    guide,
    readTime: translate("guide.readTime", { n: guide.readMinutes }),
    statusLabel: getGuideStatusLabel(guide, translate),
  }));
  const title = translate("guides.index.title");
  const intro = translate(
    allUnverified
      ? "guides.index.intro.allUnverified"
      : "guides.index.intro.someVerified",
  );

  return (
    <>
      <TranslationNotice language={lang} report={scope.report} />
      <section className="guides-index">
        <div className="guides-index-inner">
          <header className="guides-index-header">
            <h1>{title}</h1>
            <p>{intro}</p>
          </header>
          <div className="guide-list">
            {rows.map(({ guide, readTime, statusLabel }) => (
              <GuideRow
                guide={guide}
                key={guide.slug}
                lang={lang}
                readTime={readTime}
                showStatus
                statusLabel={statusLabel}
              />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
