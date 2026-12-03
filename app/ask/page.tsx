import { t } from "@/lib/i18n";

export default async function AskPage() {
  return (
    <section className="placeholder-page">
      <h1>{await t("crane.title")}</h1>
    </section>
  );
}
