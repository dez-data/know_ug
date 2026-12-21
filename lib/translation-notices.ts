export type FreshTranslationStatus =
  | "machine"
  | "edited"
  | "reviewed"
  | "missing"
  | "stale";

export type VisibleString = {
  key: string;
  text: string;
  status: FreshTranslationStatus;
};

const protectedTexts = new Set([
  "know uganda",
  "know_uganda",
  "crane",
  "nira",
  "ursb",
  "national id",
]);

export function isProtectedOnlyText(text: string): boolean {
  const normalized = text.trim();
  if (protectedTexts.has(normalized.toLowerCase())) return true;
  if (/^https?:\/\//i.test(normalized)) return true;
  if (/^\d+(?:[^\p{L}]*\d*)*$/u.test(normalized)) return true;
  if (/^\d{1,2}[ ./-][a-z]+\s+\d{4}$/iu.test(normalized)) return true;
  return false;
}

export function isTranslatableString(
  key: string,
  text: string,
  untranslatedAllowed: readonly string[] = [],
): boolean {
  return (
    !untranslatedAllowed.includes(key) && !isProtectedOnlyText(text)
  );
}

export type NoticeDecision =
  | "missing"
  | "ai"
  | "none";

export function getNoticeDecision(
  strings: readonly VisibleString[],
  untranslatedAllowed: readonly string[] = [],
): NoticeDecision {
  const translatable = strings.filter(({ key, text }) =>
    isTranslatableString(key, text, untranslatedAllowed),
  );
  if (
    translatable.some(
      ({ status }) => status === "missing" || status === "stale",
    )
  ) {
    return "missing";
  }
  if (
    translatable.some(
      ({ status }) => status === "machine" || status === "edited",
    )
  ) {
    return "ai";
  }
  return "none";
}
