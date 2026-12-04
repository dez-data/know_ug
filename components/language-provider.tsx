"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { getLanguageName, type Language } from "@/lib/languages";
import { t } from "@/lib/i18n";

type LanguageContextValue = {
  language: Language;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);
const languageAnnouncementKey = "know-uganda:pending-language-announcement";

export function queueLanguageAnnouncement(language: Language): void {
  try {
    window.sessionStorage.setItem(languageAnnouncementKey, language);
  } catch {
    // Language links remain functional when session storage is unavailable.
  }
}

export function LanguageProvider({
  children,
  lang,
}: {
  children: ReactNode;
  lang: Language;
}) {
  const announcement = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    try {
      const requestedLanguage = window.sessionStorage.getItem(
        languageAnnouncementKey,
      );
      window.sessionStorage.removeItem(languageAnnouncementKey);
      if (requestedLanguage === lang) {
        if (announcement.current) {
          announcement.current.textContent = t(lang, "lang.changed", {
            language: getLanguageName(lang),
          });
        }
      }
    } catch {
      return;
    }
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ language: lang }}>
      <span ref={announcement} className="visually-hidden" aria-live="polite" />
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }

  return context;
}
