import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  formatDate,
  getAdjacentGuides,
  getAllGuides,
  getDerivedSources,
  getGuide,
  getGuideStatus,
  guideSectionKeys,
  type Guide,
  type GuideSectionKey,
} from "@/lib/guides";
import { Button, GuideStatusTag } from "@/components/home-components";
import { getLocalizedMetadata } from "@/lib/metadata";
import { localizedHref, type Language } from "@/lib/languages";
import { t, type TranslationKey } from "@/lib/i18n";

type GuidePageProps = {
  params: Promise<{ lang: Language; slug: string }>;
};

const sectionLabels: Record<GuideSectionKey, TranslationKey> = {
  bring: "six.bring",
  fees: "six.fees",
  where: "six.where",
  time: "six.time",
  rejection: "six.rejection",
};

export function generateStaticParams() {
  return getAllGuides().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: GuidePageProps): Promise<Metadata> {
  const { lang, slug } = await params;
  const guide = getGuide(slug);

  if (!guide) {
    return getLocalizedMetadata(lang, `/guides/${slug}`, {
      title: t(lang, "notfound.title"),
      description: t(lang, "notfound.body"),
      index: false,
    });
  }

  return getLocalizedMetadata(lang, `/guides/${slug}`, {
    title: guide.title,
    description: guide.summary,
    index: getGuideStatus(guide) === "verified",
  });
}

function GuideNotice({
  status,
  lang,
}: {
  status: "unverified" | "partial";
  lang: Language;
}) {
  const isPartial = status === "partial";

  return (
    <aside className="guide-notice" aria-labelledby="guide-notice-title">
      <h2 id="guide-notice-title">
        {isPartial
          ? t(lang, "guide.partial.title")
          : t(lang, "guide.unverified.title")}
      </h2>
      <p>
        {isPartial
          ? t(lang, "guide.partial.body")
          : t(lang, "guide.unverified.body")}
      </p>
    </aside>
  );
}

function GuideSectionContent({
  guide,
  sectionKey,
  lang,
}: {
  guide: Guide;
  sectionKey: GuideSectionKey;
  lang: Language;
}) {
  const section = guide.sections[sectionKey];

  if (section.status !== "verified") {
    return <p className="guide-confirm">{t(lang, "status.confirm")}</p>;
  }

  return (
    <ul className="guide-item-list">
      {section.items.map((item, index) => (
        <li key={`${sectionKey}-${index}`}>{item}</li>
      ))}
    </ul>
  );
}

function GuideSources({ guide, lang }: { guide: Guide; lang: Language }) {
  const { sources, lastVerified } = getDerivedSources(guide);

  return (
    <>
      <h3 className="guide-sources-heading">
        {t(lang, "guide.sources.heading")}
      </h3>
      {sources.length === 0 ? (
        <p>{t(lang, "guide.sources.none")}</p>
      ) : (
        <>
          <ul className="guide-item-list guide-source-list">
            {sources.map((source, index) => (
              <li key={`${source.url}-${source.label}-${index}`}>
                <a href={source.url} target="_blank" rel="noopener noreferrer">
                  {source.label}
                </a>
              </li>
            ))}
          </ul>
          {lastVerified && (
            <p className="guide-sources-checked">
              {t(lang, "guide.sources.checked", {
                date: formatDate(lastVerified),
              })}
            </p>
          )}
        </>
      )}
    </>
  );
}

export default async function GuidePage({ params }: GuidePageProps) {
  const { lang, slug } = await params;
  const guide = getGuide(slug);

  if (!guide) {
    notFound();
  }

  const status = getGuideStatus(guide);
  const adjacent = getAdjacentGuides(guide.slug);
  // TODO: general guides may need a different structure
  const templateClass =
    guide.kind === "general" ? " guide-page--general" : "";

  return (
    <article className={`guide-page${templateClass}`}>
      <div className="guide-reading-column">
        <header className="guide-page-header">
          <div className="guide-page-source">
            <span className="guide-agency">{guide.agency}</span>
            <span className="guide-category">{guide.category}</span>
          </div>
          <h1>{guide.title}</h1>
          <p className="guide-page-summary">{guide.summary}</p>
          <p className="guide-page-read-time">
            {t(lang, "guide.readTime", { n: guide.readMinutes })}
          </p>
          <GuideStatusTag guide={guide} lang={lang} />
        </header>

        {status !== "verified" && (
          <GuideNotice
            status={status === "partial" ? "partial" : "unverified"}
            lang={lang}
          />
        )}

        <div className="guide-detail-list">
          {guideSectionKeys.map((sectionKey) => (
            <section className="guide-detail-row" key={sectionKey}>
              <h2>{t(lang, sectionLabels[sectionKey])}</h2>
              <div>
                <GuideSectionContent
                  guide={guide}
                  sectionKey={sectionKey}
                  lang={lang}
                />
              </div>
            </section>
          ))}
          <section className="guide-detail-row guide-detail-sources">
            <h2>{t(lang, "six.source")}</h2>
            <div>
              <GuideSources guide={guide} lang={lang} />
            </div>
          </section>
        </div>

        {status !== "verified" && (
          <>
            <section className="guide-ask-block">
              <h2>{t(lang, "guide.unverified.ask")}</h2>
              <ul>
                <li>{t(lang, "crane.answer.q1")}</li>
                <li>{t(lang, "crane.answer.q2")}</li>
                <li>{t(lang, "crane.answer.q3")}</li>
              </ul>
            </section>
            <div className="guide-page-actions">
              <Button
                lang={lang}
                href="/guides/prepare-office-visit"
                variant="secondary"
              >
                {t(lang, "guide.unverified.prep")}
              </Button>
              <Button lang={lang} href="/ask" variant="primary">
                {t(lang, "guide.unverified.crane")}
              </Button>
            </div>
          </>
        )}

        {(adjacent.previous || adjacent.next) && (
          <nav
            className="guide-pagination"
            aria-label={t(lang, "guide.all")}
          >
            {adjacent.previous ? (
              <Link
                aria-label={`${t(lang, "guide.prev")}: ${adjacent.previous.title}`}
                href={localizedHref(lang, `/guides/${adjacent.previous.slug}`)}
              >
                {adjacent.previous.title}
              </Link>
            ) : (
              <span />
            )}
            {adjacent.next && (
              <Link
                aria-label={`${t(lang, "guide.next")}: ${adjacent.next.title}`}
                href={localizedHref(lang, `/guides/${adjacent.next.slug}`)}
              >
                {adjacent.next.title}
              </Link>
            )}
          </nav>
        )}
      </div>
    </article>
  );
}
