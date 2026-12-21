import "server-only";

import { createTranslationScope, type TranslationScope } from "@/lib/i18n";
import type { Language } from "@/lib/languages";
import type { SiteStrings } from "@/lib/site-strings";

export function getSiteStrings(
  language: Language,
  scope: TranslationScope = createTranslationScope(language),
): SiteStrings {
  const { t } = scope;
  return {
    skip: t("skip"),
    demoNotice: t("demo.notice"),
    languageGroup: t("lang.group"),
    languageChanged: t("lang.changed"),
    navGuides: t("nav.guides"),
    navCovers: t("nav.covers"),
    navAsk: t("nav.ask"),
    menuOpen: t("nav.menu.open"),
    menuClose: t("nav.menu.close"),
    footerSlogan: t("footer.slogan"),
    footerDisclaimer: t("footer.disclaimer"),
    footerPrivacy: t("footer.privacy"),
    aiTranslated: t("ai.translated"),
    notFound: {
      title: t("notfound.title"),
      body: t("notfound.body"),
      action: t("notfound.action"),
    },
  };
}
