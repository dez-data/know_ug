import { t, type TranslationReport } from "@/lib/i18n";
import type { Language } from "@/lib/languages";

export function TranslationNotice({
  language,
  report,
}: {
  language: Language;
  report: TranslationReport;
}) {
  if (
    language === "en" ||
    (!report.fellBackToEnglish && !report.hasMachineOnly)
  ) {
    return null;
  }

  const messageKey =
    report.missingKeys.length > 0 ||
    report.staleKeys.length > 0 ||
    report.fellBackToEnglish
    ? "translation.missing"
    : "ai.translated";

  return (
    <div className="translation-missing">
      <aside className="guide-notice">
        <p>{t(language, messageKey)}</p>
      </aside>
    </div>
  );
}
