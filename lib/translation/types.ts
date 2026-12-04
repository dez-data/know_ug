export type TranslationEntry = {
  text: string;
  sourceHash: string;
  status: "machine" | "reviewed";
  needsReview: boolean;
  translatedOn: string;
  reviewedBy?: string;
};

export type GuideTranslationFile = {
  title?: TranslationEntry;
  summary?: TranslationEntry;
  agency?: TranslationEntry;
  category?: TranslationEntry;
  sections?: Record<string, Record<string, TranslationEntry>>;
};
