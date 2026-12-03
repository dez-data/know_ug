"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import english from "@/content/ui/en.json";
import { getLanguageName, type Language } from "@/lib/languages";

type LanguageContextValue = {
  language: Language;
  selectLanguage: (language: Language) => void;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({
  children,
  lang,
}: {
  children: ReactNode;
  lang: Language;
}) {
  const [language, setLanguage] = useState(lang);
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    document.cookie = `lang=${language}; Path=/; SameSite=Lax`;
    document.documentElement.lang = language;
  }, [language]);

  function selectLanguage(nextLanguage: Language) {
    setLanguage(nextLanguage);
    setAnnouncement(
      english["lang.changed"].replace("{language}", getLanguageName(nextLanguage)),
    );
  }

  return (
    <LanguageContext.Provider value={{ language, selectLanguage }}>
      <span className="visually-hidden" aria-live="polite">
        {announcement}
      </span>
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
