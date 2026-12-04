import type { Metadata } from "next";
import { headers } from "next/headers";
import { archivoFont, atkinsonFont } from "@/lib/fonts";
import { t } from "@/lib/i18n";
import {
  getHtmlLanguageCode,
  isLanguage,
  localizedHref,
  type Language,
} from "@/lib/languages";
import "./globals.css";

export const metadata: Metadata = {
  title: t("en", "notfound.title"),
  description: t("en", "notfound.body"),
};

export default async function GlobalNotFound() {
  const requestHeaders = await headers();
  const routeLanguage = requestHeaders.get("x-route-language");
  const languageValue = routeLanguage ?? "";
  const language: Language = isLanguage(languageValue) ? languageValue : "en";

  return (
    <html
      lang={getHtmlLanguageCode(language)}
      className={`${archivoFont.variable} ${atkinsonFont.variable}`}
    >
      <body>
        <main id="main">
          <section className="placeholder-page">
            <h1>{t(language, "notfound.title")}</h1>
            <p className="not-found-copy">{t(language, "notfound.body")}</p>
            <a
              className="not-found-action"
              href={localizedHref(language, "/guides")}
            >
              {t(language, "notfound.action")}
            </a>
          </section>
        </main>
      </body>
    </html>
  );
}
