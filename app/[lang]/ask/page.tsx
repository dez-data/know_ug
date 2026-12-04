import type { Metadata } from "next";
import { createTranslationScope, t } from "@/lib/i18n";
import { getAllGuides } from "@/lib/guides";
import { getLocalizedMetadata } from "@/lib/metadata";
import type { Language } from "@/lib/languages";
import { CranePage } from "@/components/crane-panel";
import { CraneStringsProvider } from "@/components/crane/strings";
import { getCraneStrings } from "@/lib/crane/strings";
import { TranslationNotice } from "@/components/translation-notice";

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
  const scope = createTranslationScope(lang);
  const strings = getCraneStrings(lang, scope);
  return (
    <>
      <TranslationNotice language={lang} report={scope.report} />
      <CraneStringsProvider value={strings}>
        <CranePage lang={lang} guides={getAllGuides()} />
      </CraneStringsProvider>
    </>
  );
}
