import Link from "next/link";
import { t } from "@/lib/i18n";

export default async function NotFound() {
  return (
    <section className="placeholder-page">
      <h1>{await t("notfound.title")}</h1>
      <p className="not-found-copy">{await t("notfound.body")}</p>
      <Link className="not-found-action" href="/guides">
        {await t("notfound.action")}
      </Link>
    </section>
  );
}
