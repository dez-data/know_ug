import type { Metadata } from "next";
import { getAllGuides, getGuide } from "@/lib/guides";
import { CoverRow, GuideRow, Button } from "@/components/home-components";
import { LanguageTiles } from "@/components/language-tiles";
import { Ticket, type TicketCopy } from "@/components/ticket";
import { getLocalizedMetadata } from "@/lib/metadata";
import type { Language } from "@/lib/languages";
import { createTranslationScope, t } from "@/lib/i18n";
import { localizeGuide } from "@/lib/guide-localization";
import { TranslationNotice } from "@/components/translation-notice";
import { getSiteConfig } from "@/lib/config-loaders";
import { getTicketData } from "@/lib/ticket-data";
import { formatDate } from "@/lib/format-date";

type HomePageProps = {
  params: Promise<{ lang: Language }>;
};

export async function generateMetadata({
  params,
}: HomePageProps): Promise<Metadata> {
  const { lang } = await params;
  return getLocalizedMetadata(lang, "/", {
    title: "Know Uganda",
    description: t(lang, "hero.intro"),
  });
}

export default async function HomePage({ params }: HomePageProps) {
  const { lang } = await params;
  const scope = createTranslationScope(lang);
  const { t: translate } = scope;
  const guides = getAllGuides().map((guide) =>
    localizeGuide(guide, lang, scope.report, {
      includeVerifiedItems: false,
    }),
  );
  const guideRows = guides.map((guide) => ({
    guide,
    readTime: translate("guide.readTime", { n: guide.readMinutes }),
  }));
  const configuredGuide = getSiteConfig().ticketGuide;
  const ticketGuide = getGuide(configuredGuide);
  if (!ticketGuide) {
    console.warn(
      `Site config ticketGuide "${configuredGuide}" does not name a listed guide; falling back to the sample ticket.`,
    );
  }
  const ticketDataGuide =
    ticketGuide && getAllGuides().some((guide) => guide.slug === ticketGuide.slug)
      ? ticketGuide
      : undefined;
  const ticketData = getTicketData(ticketDataGuide);
  const ticketTag =
    ticketData.tag === "verified"
      ? translate("status.verified", {
          date: ticketData.lastVerified
            ? formatDate(ticketData.lastVerified)
            : "",
        })
      : ticketData.tag === "partial"
        ? translate("status.partial")
        : translate("ticket.tag");
  const ticketCopy: TicketCopy = {
    legend: translate("ticket.legend"),
    bar: translate("ticket.bar"),
    title: ticketDataGuide?.title ?? translate("ticket.title"),
    footer: translate("ticket.footer"),
    statusConfirm: translate("status.confirm"),
    seeGuide: translate("ticket.value.see"),
    rowLabels: {
      bring: translate("six.bring"),
      fees: translate("six.fees"),
      where: translate("six.where"),
      time: translate("six.time"),
      rejection: translate("six.rejection"),
      source: translate("six.source"),
    },
  };
  const languageGroup = translate("lang.group");

  return (
    <>
      <TranslationNotice language={lang} report={scope.report} />
      <section className="home-hero">
        <div className="home-hero-inner">
          <div className="hero-copy">
            <h1>{translate("hero.title")}</h1>
            <p>{translate("hero.intro")}</p>
            <div className="hero-buttons">
              <Button lang={lang} href="#guides" icon="down" variant="primary">
                {translate("hero.cta.guides")}
              </Button>
              <Button
                lang={lang}
                href="/ask"
                icon="bird"
                variant="secondary"
              >
                {translate("hero.cta.ask")}
              </Button>
            </div>
          </div>
          <Ticket
            copy={ticketCopy}
            data={ticketData}
            guideSlug={ticketDataGuide?.slug ?? "apply-national-id"}
            lang={lang}
            tag={ticketTag}
          />
        </div>
      </section>

      <section className="home-guides" id="guides">
        <div className="home-section-inner">
          <h2>{translate("guides.heading")}</h2>
          <div className="guide-list">
            {guideRows.map(({ guide, readTime }) => (
              <GuideRow
                guide={guide}
                key={guide.slug}
                lang={lang}
                readTime={readTime}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="home-covers" id="covers">
        <div className="home-section-inner covers-layout">
          <div className="covers-intro">
            <h2>{translate("covers.heading")}</h2>
            <p>{translate("covers.copy")}</p>
          </div>
          <div className="covers-list">
            <CoverRow
              term={translate("six.bring")}
              description={translate("six.bring.desc")}
            />
            <CoverRow
              term={translate("six.fees")}
              description={translate("six.fees.desc")}
            />
            <CoverRow
              term={translate("six.where")}
              description={translate("six.where.desc")}
            />
            <CoverRow
              term={translate("six.time")}
              description={translate("six.time.desc")}
            />
            <CoverRow
              term={translate("six.rejection")}
              description={translate("six.rejection.desc")}
            />
            <CoverRow
              term={translate("six.source")}
              description={translate("six.source.desc")}
            />
          </div>
        </div>
      </section>

      <section className="home-language">
        <div className="home-section-inner language-layout">
          <div className="language-copy">
            <h2>{translate("language.heading")}</h2>
            <p>{translate("language.copy")}</p>
            <p className="language-warning">{translate("ai.translated")}</p>
          </div>
          <LanguageTiles languageLabel={languageGroup} />
        </div>
      </section>
    </>
  );
}
