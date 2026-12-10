import type { Language } from "@/lib/languages";
import type { GuideSectionKey } from "@/lib/guide-sections";

export type CraneLanguage = Language;

export type CraneIntent = {
  slug: string;
  section: GuideSectionKey;
};

export type CraneRequest = {
  message: string;
  lang: CraneLanguage;
  intent?: CraneIntent;
  context?: { slug: string };
};

export type CraneChip = {
  labelKey: string;
  intent: CraneIntent;
};

export type CraneResponse = {
  kind:
    | "answer"
    | "unverified"
    | "notcovered"
    | "offtopic"
    | "clarify"
    | "whichGuide";
  text: string;
  topic?: string;
  items?: string[];
  sources: {
    slug: string;
    title: string;
    status: "verified" | "partial" | "unverified";
    lastVerified: string | null;
  }[];
  suggestedQuestions?: string[];
  chips?: CraneChip[];
};

export type CraneErrorCode =
  | "unavailable"
  | "offline"
  | "ratelimit"
  | "toolong"
  | "invalid"
  | "mic_denied"
  | "stt_failed"
  | "tts_failed";

export type CraneError = {
  code: CraneErrorCode;
};

export type CraneResult = CraneResponse | CraneError;
