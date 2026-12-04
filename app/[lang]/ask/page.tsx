import type { Metadata } from "next";
import { t } from "@/lib/i18n";
import { getLocalizedMetadata } from "@/lib/metadata";
import type { Language } from "@/lib/languages";

type AskPageProps = {
  params: Promise<{ lang: Language }>;
};

export async function generateMetadata({
  params,
}: AskPageProps): Promise<Metadata> {
  const { lang } = await params;
  return getLocalizedMetadata(lang, "/ask", {
    title: t(lang, "crane.title"),
    description: t(lang, "crane.intro"),
  });
}

export default async function AskPage({ params }: AskPageProps) {
  const { lang } = await params;
  return (
    <section className="placeholder-page">
      <h1>{t(lang, "crane.title")}</h1>
    </section>
  );
}
