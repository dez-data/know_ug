"use client";

import Link from "next/link";
import { localizedHref } from "@/lib/languages";
import { useLanguage } from "@/components/language-provider";

export default function NotFound() {
  const { language, notFound } = useLanguage();

  return (
    <section className="placeholder-page">
      <h1>{notFound.title}</h1>
      <p className="not-found-copy">{notFound.body}</p>
      <Link
        className="not-found-action"
        href={localizedHref(language, "/guides")}
      >
        {notFound.action}
      </Link>
    </section>
  );
}
