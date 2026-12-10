import type { CraneResponse } from "@/lib/crane/types";

const longDigitSequence = /\d(?:[\d -]*\d){7,}/;
const ugandanPhone = /(?:\+256[\s-]*\d(?:[\s-]*\d){6,}|(?<!\d)07[\s-]*\d(?:[\s-]*\d){7,})/i;
const ugandanNationalId = /(?<![A-Z0-9])(?:CM|CF)[A-Z0-9]{12}(?![A-Z0-9])/i;
const emailAddress = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;

export function containsLikelyPersonalData(message: string): boolean {
  return (
    longDigitSequence.test(message) ||
    ugandanPhone.test(message) ||
    ugandanNationalId.test(message) ||
    emailAddress.test(message)
  );
}

export function createPrivacyResponse(text: string): CraneResponse {
  return { kind: "offtopic", text, sources: [] };
}
