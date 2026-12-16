import type { Metadata } from "next";
import { TranslationNotice } from "@/components/translation-notice";
import { createTranslationScope } from "@/lib/i18n";
import { getLocalizedMetadata } from "@/lib/metadata";
import type { Language } from "@/lib/languages";

type PrivacyPageProps = {
  params: Promise<{ lang: Language }>;
};

export async function generateMetadata({
  params,
}: PrivacyPageProps): Promise<Metadata> {
  const { lang } = await params;
  const { t } = createTranslationScope(lang, ["privacy.title"]);
  return getLocalizedMetadata(lang, "/privacy", {
    title: t("privacy.title"),
    index: false,
  });
}

export default async function PrivacyPage({ params }: PrivacyPageProps) {
  const { lang } = await params;
  const scope = createTranslationScope(lang, [
    "privacy.title",
    "privacy.p1",
    "privacy.p2",
    "privacy.p3",
  ]);
  const { t } = scope;

  // Verify these statements against the implementation and AI providers' terms before launch.
  return (
    <>
      <TranslationNotice language={lang} report={scope.report} />
      <article className="privacy-page">
        <div className="guide-reading-column">
          <h1>{t("privacy.title")}</h1>
          <p>{t("privacy.p1")}</p>
          <p>{t("privacy.p2")}</p>
          <p>{t("privacy.p3")}</p>
        </div>
      </article>
    </>
  );
}
