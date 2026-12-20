export type TranslationEntry = {
  text: string;
  sourceHash: string;
  status: "machine" | "edited" | "reviewed";
  needsReview: boolean;
  translatedOn: string;
  editedBy?: string;
  editedOn?: string;
  reviewedBy?: string;
  reviewedOn?: string;
};

export type GuideTranslationFile = {
  title?: TranslationEntry;
  summary?: TranslationEntry;
  agency?: TranslationEntry;
  category?: TranslationEntry;
  sections?: Record<string, Record<string, TranslationEntry>>;
};
