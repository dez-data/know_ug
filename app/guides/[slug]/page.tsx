import { t } from "@/lib/i18n";

export default async function GuidePlaceholderPage() {
  return (
    <section className="placeholder-page">
      <h1>{await t("guide.before")}</h1>
    </section>
  );
}
