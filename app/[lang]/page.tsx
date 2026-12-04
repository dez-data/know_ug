import type { Metadata } from "next";
import { getAllGuides } from "@/lib/guides";
import { CoverRow, GuideRow, Button } from "@/components/home-components";
import { LanguageTiles } from "@/components/language-tiles";
import { Ticket } from "@/components/ticket";
import { getLocalizedMetadata } from "@/lib/metadata";
import type { Language } from "@/lib/languages";
import { t } from "@/lib/i18n";

type HomePageProps = {
  params: Promise<{ lang: Language }>;
};

export async function generateMetadata({
  params,
}: HomePageProps): Promise<Metadata> {
  const { lang } = await params;
  return getLocalizedMetadata(lang, "/", {
    title: "know_uganda",
    description: t(lang, "hero.intro"),
  });
}

export default async function HomePage({ params }: HomePageProps) {
  const { lang } = await params;
  const guides = getAllGuides();

  return (
    <>
      <section className="home-hero">
        <div className="home-hero-inner">
          <div className="hero-copy">
            <h1>{t(lang, "hero.title")}</h1>
            <p>{t(lang, "hero.intro")}</p>
            <div className="hero-buttons">
              <Button lang={lang} href="#guides" icon="down" variant="primary">
                {t(lang, "hero.cta.guides")}
              </Button>
              <Button
                lang={lang}
                href="/ask"
                icon="bird"
                variant="secondary"
              >
                {t(lang, "hero.cta.ask")}
              </Button>
            </div>
          </div>
          <Ticket lang={lang} />
        </div>
      </section>

      <section className="home-guides" id="guides">
        <div className="home-section-inner">
          <h2>{t(lang, "guides.heading")}</h2>
          <div className="guide-list">
            {guides.map((guide) => (
              <GuideRow guide={guide} key={guide.slug} lang={lang} />
            ))}
          </div>
        </div>
      </section>

      <section className="home-covers" id="covers">
        <div className="home-section-inner covers-layout">
          <div className="covers-intro">
            <h2>{t(lang, "covers.heading")}</h2>
            <p>{t(lang, "covers.copy")}</p>
          </div>
          <div className="covers-list">
            <CoverRow
              term={t(lang, "six.bring")}
              description={t(lang, "six.bring.desc")}
            />
            <CoverRow
              term={t(lang, "six.fees")}
              description={t(lang, "six.fees.desc")}
            />
            <CoverRow
              term={t(lang, "six.where")}
              description={t(lang, "six.where.desc")}
            />
            <CoverRow
              term={t(lang, "six.time")}
              description={t(lang, "six.time.desc")}
            />
            <CoverRow
              term={t(lang, "six.rejection")}
              description={t(lang, "six.rejection.desc")}
            />
            <CoverRow
              term={t(lang, "six.source")}
              description={t(lang, "six.source.desc")}
            />
          </div>
        </div>
      </section>

      <section className="home-language">
        <div className="home-section-inner language-layout">
          <div className="language-copy">
            <h2>{t(lang, "language.heading")}</h2>
            <p>{t(lang, "language.copy")}</p>
            <p className="language-warning">{t(lang, "ai.translated")}</p>
          </div>
          <LanguageTiles />
        </div>
      </section>
    </>
  );
}
