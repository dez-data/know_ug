import { t } from "@/lib/i18n";
import english from "@/content/ui/en.json";
import { guides } from "@/content/guides";
import { CoverRow, GuideRow, Button } from "@/components/home-components";
import { LanguageTiles } from "@/components/language-tiles";
import { Ticket } from "@/components/ticket";

export default async function HomePage() {
  return (
    <>
      <section className="home-hero">
        <div className="home-hero-inner">
          <div className="hero-copy">
            <h1>{await t("hero.title")}</h1>
            <p>{await t("hero.intro")}</p>
            <div className="hero-buttons">
              <Button href="#guides" icon="down" variant="primary">
                {english["hero.cta.guides"]}
              </Button>
              <Button href="/ask" icon="bird" variant="secondary">
                {english["hero.cta.ask"]}
              </Button>
            </div>
          </div>
          <Ticket />
        </div>
      </section>

      <section className="home-guides" id="guides">
        <div className="home-section-inner">
          <h2>{english["guides.heading"]}</h2>
          <div className="guide-list">
            {guides.map((guide) => (
              <GuideRow guide={guide} key={guide.slug} />
            ))}
          </div>
        </div>
      </section>

      <section className="home-covers" id="covers">
        <div className="home-section-inner covers-layout">
          <div className="covers-intro">
            <h2>{english["covers.heading"]}</h2>
            <p>{english["covers.copy"]}</p>
          </div>
          <div className="covers-list">
            <CoverRow
              term={english["six.bring"]}
              description={english["six.bring.desc"]}
            />
            <CoverRow
              term={english["six.fees"]}
              description={english["six.fees.desc"]}
            />
            <CoverRow
              term={english["six.where"]}
              description={english["six.where.desc"]}
            />
            <CoverRow
              term={english["six.time"]}
              description={english["six.time.desc"]}
            />
            <CoverRow
              term={english["six.rejection"]}
              description={english["six.rejection.desc"]}
            />
            <CoverRow
              term={english["six.source"]}
              description={english["six.source.desc"]}
            />
          </div>
        </div>
      </section>

      <section className="home-language">
        <div className="home-section-inner language-layout">
          <div className="language-copy">
            <h2>{english["language.heading"]}</h2>
            <p>{english["language.copy"]}</p>
            <p className="language-warning">{english["ai.translated"]}</p>
          </div>
          <LanguageTiles />
        </div>
      </section>
    </>
  );
}
