import type { Guide } from "@/lib/guides";
import type { GuideSectionKey } from "@/lib/guide-sections";

export const guideAliases: Record<string, readonly string[]> = {
  "apply-national-id": ["national id", "nira", "id card", "identity card", "nin"],
  "apply-passport": ["passport", "travel document"],
  "register-business-name": [
    "business name",
    "ursb",
    "register a business",
    "business registration",
  ],
  "prepare-office-visit": [
    "office visit",
    "before i go",
    "prepare",
    "what to ask",
  ],
  "read-in-your-language": [
    "translation",
    "translate",
    "luganda",
    "runyankole",
    "acholi",
    "language",
  ],
};

export const sectionKeywords: Record<
  GuideSectionKey,
  readonly string[]
> = {
  bring: ["bring", "carry", "documents", "requirements", "need", "papers", "what do i need"],
  fees: ["fee", "fees", "cost", "price", "pay", "payment", "how much"],
  where: ["where", "office", "location", "address", "go to"],
  time: ["how long", "days", "weeks", "duration", "how soon", "processing time"],
  rejection: [
    "turned back",
    "rejected",
    "refused",
    "denied",
    "mistake",
    "why applications",
  ],
};

export const genericDomainWords = [
  "office",
  "government",
  "document",
  "apply",
  "visit",
  "form",
  "licence",
  "permit",
  "registration",
] as const;

export type IntentMatch =
  | { kind: "matched"; slug: string; section: GuideSectionKey }
  | { kind: "clarify"; slug: string }
  | { kind: "whichGuide"; section: GuideSectionKey }
  | { kind: "notcovered" }
  | { kind: "offtopic" };

export function normalizeIntentText(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function matchingScore(text: string, terms: readonly string[]): number {
  let score = 0;
  for (const term of terms) {
    const normalizedTerm = normalizeIntentText(term);
    if (` ${text} `.includes(` ${normalizedTerm} `)) {
      score += normalizedTerm.split(" ").length;
    }
  }
  return score;
}

function choose<T extends string>(
  candidates: readonly T[],
  scoreFor: (candidate: T) => number,
): T | undefined {
  const scored = candidates
    .map((candidate) => ({ candidate, score: scoreFor(candidate) }))
    .filter(({ score }) => score > 0)
    .sort((left, right) => right.score - left.score);
  if (scored.length === 0 || scored[0].score === scored[1]?.score) {
    return undefined;
  }
  return scored[0].candidate;
}

export function matchCraneIntent(
  message: string,
  guides: Guide[],
  contextSlug?: string,
): IntentMatch {
  const text = normalizeIntentText(message);
  const slug = choose(Object.keys(guideAliases), (candidate) =>
    matchingScore(text, guideAliases[candidate]),
  );
  const section = choose(
    Object.keys(sectionKeywords) as GuideSectionKey[],
    (candidate) => matchingScore(text, sectionKeywords[candidate]),
  );

  if (slug && !guides.some((guide) => guide.slug === slug)) {
    return { kind: "notcovered" };
  }
  if (slug && section) {
    return { kind: "matched", slug, section };
  }
  if (slug) {
    return { kind: "clarify", slug };
  }
  if (section) {
    if (contextSlug && guides.some((guide) => guide.slug === contextSlug)) {
      return { kind: "matched", slug: contextSlug, section };
    }
    return { kind: "whichGuide", section };
  }
  return genericDomainWords.some((word) =>
    ` ${text} `.includes(` ${word} `),
  )
    ? { kind: "notcovered" }
    : { kind: "offtopic" };
}
