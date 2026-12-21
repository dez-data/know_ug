import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getAdjacentGuides,
  getAllGuides,
  getDerivedSources,
  getGuide,
  getGuideStatus,
  guideSectionKeys,
  type Guide,
  type GuideSource,
  type GuideSectionKey,
} from "@/lib/guides";
import {
  Button,
  getGuideStatusLabel,
  GuideStatusTag,
} from "@/components/home-components";
import { getLocalizedMetadata } from "@/lib/metadata";
import { localizedHref, type Language } from "@/lib/languages";
import { createTranslationScope, t, type TranslationKey } from "@/lib/i18n";
import { localizeGuide } from "@/lib/guide-localization";
import { TranslationNotice } from "@/components/translation-notice";
import { formatDate } from "@/lib/format-date";
import { getGuideCorrectionUrl } from "@/lib/github";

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

export const dynamicParams = false;

export async function generateMetadata({
  params,
}: GuidePageProps): Promise<Metadata> {
  const { lang, slug } = await params;
  const sourceGuide = getGuide(slug);

  if (!sourceGuide) {
    return getLocalizedMetadata(lang, `/guides/${slug}`, {
      title: t(lang, "notfound.title"),
      description: t(lang, "notfound.body"),
      index: false,
    });
  }

  const scope = createTranslationScope(lang);
  const guide = localizeGuide(sourceGuide, lang, scope.report, {
    includeVerifiedItems: false,
  });
  return getLocalizedMetadata(lang, `/guides/${slug}`, {
    title: guide.title,
    description: guide.summary,
    index: getGuideStatus(guide) === "verified",
  });
}

function GuideNotice({
  title,
  body,
}: {
  title: string;
  body: string;
}) {
  return (
    <aside className="guide-notice" aria-labelledby="guide-notice-title">
      <h2 id="guide-notice-title">{title}</h2>
      <p>{body}</p>
    </aside>
  );
}

function GuideSectionContent({
  guide,
  sectionKey,
  confirmLabel,
}: {
  guide: Guide;
  sectionKey: GuideSectionKey;
  confirmLabel: string;
}) {
  const section = guide.sections[sectionKey];

  if (section.status !== "verified") {
    return <p className="guide-confirm">{confirmLabel}</p>;
  }

  return (
    <ul className="guide-item-list">
      {section.items.map((item, index) => (
        <li key={`${sectionKey}-${index}`}>{item}</li>
      ))}
    </ul>
  );
}

function GuideSources({
  sources,
  lastVerified,
  heading,
  emptyLabel,
  checkedLabel,
}: {
  sources: GuideSource[];
  lastVerified: string | null;
  heading: string;
  emptyLabel: string;
  checkedLabel?: string;
}) {
  return (
    <>
      <h3 className="guide-sources-heading">{heading}</h3>
      {sources.length === 0 ? (
        <p>{emptyLabel}</p>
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
          {lastVerified && checkedLabel && (
            <p className="guide-sources-checked">
              {checkedLabel}
            </p>
          )}
        </>
      )}
    </>
  );
}

export default async function GuidePage({ params }: GuidePageProps) {
  const { lang, slug } = await params;
  const sourceGuide = getGuide(slug);

  if (!sourceGuide) {
    notFound();
  }

  const scope = createTranslationScope(lang);
  const { t: translate } = scope;
  const guide = localizeGuide(sourceGuide, lang, scope.report);
  const status = getGuideStatus(guide);
  const adjacent = getAdjacentGuides(guide.slug);
  const previous = adjacent.previous
    ? localizeGuide(adjacent.previous, lang, scope.report, {
        includeVerifiedItems: false,
        fields: ["title"],
      })
    : null;
  const next = adjacent.next
    ? localizeGuide(adjacent.next, lang, scope.report, {
        includeVerifiedItems: false,
        fields: ["title"],
      })
    : null;
  const statusLabel = getGuideStatusLabel(guide, translate);
  const { sources, lastVerified } = getDerivedSources(guide);
  const isPartial = status === "partial";
  const notice = status !== "verified"
    ? {
        title: translate(
          isPartial ? "guide.partial.title" : "guide.unverified.title",
        ),
        body: translate(
          isPartial ? "guide.partial.body" : "guide.unverified.body",
        ),
      }
    : null;
  const sectionHeadings = Object.fromEntries(
    guideSectionKeys.map((key) => [key, translate(sectionLabels[key])]),
  ) as Record<GuideSectionKey, string>;
  const sectionConfirm = guideSectionKeys.some(
    (sectionKey) => guide.sections[sectionKey].status !== "verified",
  )
    ? translate("status.confirm")
    : "";
  const sourceHeading = translate("guide.sources.heading");
  const sourceEmpty = sources.length === 0
    ? translate("guide.sources.none")
    : "";
  const sourceChecked = lastVerified
    ? translate("guide.sources.checked", {
        date: formatDate(lastVerified),
      })
    : undefined;
  const reportUrl = getGuideCorrectionUrl(guide.slug);
  const reportLabel = translate("guide.report.label");
  const reportHelp = translate("guide.report.help");
  const readTime = translate("guide.readTime", { n: guide.readMinutes });
  const sixSource = translate("six.source");
  const unverifiedAsk = status !== "verified"
    ? translate("guide.unverified.ask")
    : "";
  const questionPrompts = status !== "verified"
    ? [
        translate("crane.answer.q1"),
        translate("crane.answer.q2"),
        translate("crane.answer.q3"),
      ]
    : [];
  const prepareLabel = status !== "verified"
    ? translate("guide.unverified.prep")
    : "";
  const craneLabel = status !== "verified"
    ? translate("guide.unverified.crane")
    : "";
  const allGuidesLabel = previous || next ? translate("guide.all") : "";
  const previousLabel = previous ? translate("guide.prev") : "";
  const nextLabel = next ? translate("guide.next") : "";

  const templateClass =
    guide.kind === "general" ? " guide-page--general" : "";

  return (
    <>
      <TranslationNotice language={lang} report={scope.report} />
      <article className={`guide-page${templateClass}`}>
        <div className="guide-reading-column">
          <header className="guide-page-header">
            <div className="guide-page-source">
              <span className="guide-agency">{guide.agency}</span>
              <span className="guide-category">{guide.category}</span>
            </div>
            <h1>{guide.title}</h1>
            <p className="guide-page-summary">{guide.summary}</p>
            <p className="guide-page-read-time">{readTime}</p>
            <GuideStatusTag guide={guide} label={statusLabel} />
          </header>

          {notice && <GuideNotice title={notice.title} body={notice.body} />}

          <div className="guide-detail-list">
            {guideSectionKeys.map((sectionKey) => (
              <section
                className="guide-detail-row"
                id={sectionKey}
                key={sectionKey}
              >
                <h2>{sectionHeadings[sectionKey]}</h2>
                <div>
                  <GuideSectionContent
                    guide={guide}
                    sectionKey={sectionKey}
                    confirmLabel={sectionConfirm}
                  />
                </div>
              </section>
            ))}
            <section
              className="guide-detail-row guide-detail-sources"
              id="source"
            >
              <h2>{sixSource}</h2>
              <div>
                <GuideSources
                  sources={sources}
                  lastVerified={lastVerified}
                  heading={sourceHeading}
                  emptyLabel={sourceEmpty}
                  checkedLabel={sourceChecked}
                />
              </div>
            </section>
          </div>

          <div className="guide-report">
            <a href={reportUrl}>{reportLabel}</a>
            <p>{reportHelp}</p>
          </div>

          {status !== "verified" && (
            <>
              <section className="guide-ask-block">
                <h2>{unverifiedAsk}</h2>
                <ul>
                  {questionPrompts.map((question) => (
                    <li key={question}>{question}</li>
                  ))}
                </ul>
              </section>
              <div className="guide-page-actions">
                <Button
                  lang={lang}
                  href="/guides/prepare-office-visit"
                  variant="secondary"
                >
                  {prepareLabel}
                </Button>
                <Button lang={lang} href="/ask" variant="primary">
                  {craneLabel}
                </Button>
              </div>
            </>
          )}

          {(previous || next) && (
            <nav
              className="guide-pagination"
              aria-label={allGuidesLabel}
            >
              {previous ? (
                <Link
                  aria-label={`${previousLabel}: ${previous.title}`}
                  href={localizedHref(lang, `/guides/${previous.slug}`)}
                >
                  {previous.title}
                </Link>
              ) : (
                <span />
              )}
              {next && (
                <Link
                  aria-label={`${nextLabel}: ${next.title}`}
                  href={localizedHref(lang, `/guides/${next.slug}`)}
                >
                  {next.title}
                </Link>
              )}
            </nav>
          )}
        </div>
      </article>
    </>
  );
}
