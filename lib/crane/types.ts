export type CraneLanguage = "en" | "lug" | "nyn" | "ach";

export type CraneRequest = {
  message: string;
  lang: CraneLanguage;
};

export type CraneResponse = {
  kind: "answer" | "unverified" | "notcovered" | "offtopic";
  text: string;
  topic?: string;
  sources: {
    slug: string;
    title: string;
    status: "verified" | "partial" | "unverified";
    lastVerified: string | null;
  }[];
  suggestedQuestions?: string[];
};

export type CraneErrorCode =
  | "unavailable"
  | "offline"
  | "ratelimit"
  | "toolong"
  | "mic_denied"
  | "stt_failed"
  | "tts_failed";

export type CraneError = {
  code: CraneErrorCode;
};

export type CraneResult = CraneResponse | CraneError;
