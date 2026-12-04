"use client";

import {
  createContext,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { formatTemplate } from "@/lib/format-template";
import type { Language } from "@/lib/languages";
import type { CraneStringKey, CraneStringsData } from "@/lib/crane/strings-types";

type CraneStringsContextValue = {
  t: (
    key: CraneStringKey,
    vars?: Record<string, string | number>,
  ) => string;
  languageName: (language: Language) => string;
  languageGroup: string;
  disclaimer: (language: Language) => string;
};

const CraneStringsContext = createContext<CraneStringsContextValue | null>(null);

export function CraneStringsProvider({
  value,
  children,
}: {
  value: CraneStringsData;
  children: ReactNode;
}) {
  const contextValue = useMemo<CraneStringsContextValue>(() => {
    function translate(
      key: CraneStringKey,
      vars: Record<string, string | number> = {},
    ): string {
      const template = value.dictionary[key];
      if (typeof template !== "string") {
        throw new Error(`Missing Crane string "${key}".`);
      }
      return formatTemplate(template, vars);
    }

    return {
      t: translate,
      languageName: (language) => value.languageNames[language],
      languageGroup: value.languageGroup,
      disclaimer: (language) =>
        translate(language === "en" ? "crane.ai" : "crane.ai.translated"),
    };
  }, [value]);

  return (
    <CraneStringsContext.Provider value={contextValue}>
      {children}
    </CraneStringsContext.Provider>
  );
}

export function useCraneStrings(): CraneStringsContextValue {
  const context = useContext(CraneStringsContext);
  if (!context) {
    throw new Error("useCraneStrings must be used within CraneStringsProvider");
  }
  return context;
}
