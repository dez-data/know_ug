"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { getLanguageName, type Language } from "@/lib/languages";
import { formatTemplate } from "@/lib/format-template";
import type { NotFoundStrings } from "@/lib/site-strings";

type LanguageContextValue = {
  language: Language;
  notFound: NotFoundStrings;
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
  languageChangedTemplate,
  notFound,
}: {
  children: ReactNode;
  lang: Language;
  languageChangedTemplate: string;
  notFound: NotFoundStrings;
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
          announcement.current.textContent = formatTemplate(
            languageChangedTemplate,
            { language: getLanguageName(lang) },
          );
        }
      }
    } catch {
      return;
    }
  }, [lang, languageChangedTemplate]);

  return (
    <LanguageContext.Provider value={{ language: lang, notFound }}>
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
