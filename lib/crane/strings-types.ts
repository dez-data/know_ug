import type { Language } from "@/lib/languages";

export type CraneStringKey =
  | `crane.${string}`
  | `status.${string}`
  | "ai.translated";

export type CraneStringsData = {
  dictionary: Partial<Record<CraneStringKey, string>>;
  languageNames: Record<Language, string>;
  languageGroup: string;
};
