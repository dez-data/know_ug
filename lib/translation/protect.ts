export const protectedTerms = [
  "NIRA",
  "URSB",
  "National ID",
  "Crane",
  "know_uganda",
] as const;

const placeholderPattern = /\{[^{}]+\}/g;
const datePattern =
  /\b(?:\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4}|\d{1,2}\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{4}|(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{1,2},?\s+\d{4})\b/gi;
const currencyAmountPattern =
  /(?:\b(?:UGX|USh|USH|USD|EUR|GBP|Shs?\.?)\s*|[$£€₦]\s*)\d[\d,]*(?:\.\d+)?|\d[\d,]*(?:\.\d+)?\s*\b(?:UGX|USh|USH|USD|EUR|GBP|Shs?\.?)\b/gi;
const numberPattern = /\d+/g;
const protectedTermPattern = /\b(?:NIRA|URSB|National ID|Crane)\b|know_uganda/g;

function matches(pattern: RegExp, text: string): string[] {
  return Array.from(text.matchAll(new RegExp(pattern.source, pattern.flags))).map(
    ([value]) => value,
  );
}

function countTokens(tokens: string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const token of tokens) {
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }
  return counts;
}

export function getProtectedTokens(text: string): string[] {
  return [
    ...matches(protectedTermPattern, text),
    ...matches(placeholderPattern, text),
    ...matches(datePattern, text),
    ...matches(currencyAmountPattern, text),
    ...matches(numberPattern, text),
  ];
}

export function getProtectionFailures(
  source: string,
  translated: string,
): string[] {
  const sourceCounts = countTokens(getProtectedTokens(source));
  const translatedCounts = countTokens(getProtectedTokens(translated));
  const failures: string[] = [];

  for (const [token, count] of sourceCounts) {
    const translatedCount = translatedCounts.get(token) ?? 0;
    if (translatedCount < count) {
      failures.push(`Missing or altered protected content: "${token}".`);
    }
  }
  for (const [token, count] of translatedCounts) {
    const sourceCount = sourceCounts.get(token) ?? 0;
    if (count > sourceCount) {
      failures.push(`Unexpected protected content: "${token}".`);
    }
  }

  return failures;
}

export function isProtectedTranslationValid(
  source: string,
  translated: string,
): boolean {
  return getProtectionFailures(source, translated).length === 0;
}

export function containsOnlyProtectedContent(text: string): boolean {
  const stripped = text
    .replace(protectedTermPattern, "")
    .replace(placeholderPattern, "")
    .replace(datePattern, "")
    .replace(currencyAmountPattern, "")
    .replace(numberPattern, "")
    .replace(/[\W_]+/g, "");

  return stripped.length === 0;
}
