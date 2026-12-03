import { t } from "@/lib/i18n";

export default async function HomePage() {
  return (
    <section className="placeholder-page">
      <h1>{await t("hero.title")}</h1>
    </section>
  );
}
