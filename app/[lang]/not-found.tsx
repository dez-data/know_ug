"use client";

import Link from "next/link";
import { t } from "@/lib/i18n";
import { localizedHref } from "@/lib/languages";
import { useLanguage } from "@/components/language-provider";

export default function NotFound() {
  const { language } = useLanguage();

  return (
    <section className="placeholder-page">
      <h1>{t(language, "notfound.title")}</h1>
      <p className="not-found-copy">{t(language, "notfound.body")}</p>
      <Link
        className="not-found-action"
        href={localizedHref(language, "/guides")}
      >
        {t(language, "notfound.action")}
      </Link>
    </section>
  );
}
