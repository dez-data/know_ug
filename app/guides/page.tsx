import { t } from "@/lib/i18n";

export default async function GuidesPage() {
  return (
    <section className="placeholder-page">
      <h1>{await t("guides.index.title")}</h1>
    </section>
  );
}
