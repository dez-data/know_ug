import type { Guide, GuideSectionKey } from "@/lib/guides";
import { craneConfig } from "@/lib/crane/config";
import type { CraneErrorCode, CraneLanguage, CraneRequest, CraneResult } from "@/lib/crane/types";
import type { CraneStringKey } from "@/lib/crane/strings-types";

type CraneTranslator = (
  language: CraneLanguage,
  key: CraneStringKey,
  vars?: Record<string, string | number>,
) => string;

type TopicMatch = {
  section: GuideSectionKey;
  label: string;
  terms: string[];
};

const guideAliases: Record<string, string[]> = {
  "apply-national-id": ["national id", "nira"],
  "apply-passport": ["passport"],
  "register-business-name": ["business", "ursb"],
  "prepare-office-visit": ["office visit", "prepare for an office", "office"],
  "read-in-your-language": ["language", "translation", "translate"],
};

const topicMatches: TopicMatch[] = [
  {
    section: "rejection",
    label: "reasons",
    terms: ["turned back", "turn back", "sent back", "reject", "rejected", "refused"],
  },
  {
    section: "time",
    label: "timeline",
    terms: ["how long", "timeline", "time", "take", "takes", "days", "weeks", "when"],
  },
  {
    section: "fees",
    label: "fees",
    terms: ["fee", "fees", "cost", "price", "pay", "payment", "money", "how much"],
  },
  {
    section: "where",
    label: "office",
    terms: ["where", "office", "location", "address", "go to"],
  },
  {
    section: "bring",
    label: "document list",
    terms: ["bring", "document", "documents", "paper", "papers", "what do i need"],
  },
];

const administrativeTerms = [
  "government",
  "application",
  "apply",
  "register",
  "office",
  "document",
  "fee",
  "cost",
  "form",
  "permit",
  "license",
  "licence",
  "certificate",
  "passport",
  "national id",
  "business",
  "tax",
  "appointment",
  "visa",
  "birth",
  "marriage",
  "guide",
];

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function findGuide(question: string, guides: Guide[]): Guide | undefined {
  const normalizedQuestion = normalize(question);

  return guides.find((guide) => {
    const dataTerms = [guide.title, guide.agency].filter(
      (term) => normalize(term) !== "every office",
    );
    const aliases = guideAliases[guide.slug] ?? [];

    return [...dataTerms, ...aliases].some((term) => {
      const normalizedTerm = normalize(term);
      return normalizedTerm.length > 0 && normalizedQuestion.includes(normalizedTerm);
    });
  });
}

function findTopic(question: string): TopicMatch | undefined {
  const normalizedQuestion = normalize(question);
  return topicMatches.find(({ terms }) =>
    terms.some((term) => normalizedQuestion.includes(normalize(term))),
  );
}

function getStatus(guide: Guide): "verified" | "partial" | "unverified" {
  const sections = Object.values(guide.sections);
  const verifiedCount = sections.filter(
    (section) => section.status === "verified",
  ).length;

  if (verifiedCount === sections.length) {
    return "verified";
  }
  return verifiedCount > 0 ? "partial" : "unverified";
}

function getLastVerified(guide: Guide): string | null {
  const dates = Object.values(guide.sections)
    .filter((section) => section.status === "verified")
    .map((section) => section.lastVerified)
    .filter((date): date is string => date !== null)
    .sort();
  return dates.at(-1) ?? null;
}

function getErrorCode(message: string): CraneErrorCode | undefined {
  if (message.length > craneConfig.maxQuestionLength) {
    return "toolong";
  }
  if (process.env.NODE_ENV === "production") {
    return undefined;
  }

  const triggers: Record<string, CraneErrorCode> = {
    "/offline": "offline",
    "/ratelimit": "ratelimit",
    "/unavailable": "unavailable",
  };
  return triggers[message.trim().toLowerCase()];
}

function getUnverifiedQuestions(
  language: CraneLanguage,
  translate: CraneTranslator,
): string[] {
  return [
    translate(language, "crane.answer.q1"),
    translate(language, "crane.answer.q2"),
    translate(language, "crane.answer.q3"),
  ];
}

function getOffTopicQuestions(
  language: CraneLanguage,
  translate: CraneTranslator,
): string[] {
  return [
    translate(language, "crane.chip1"),
    translate(language, "crane.chip2"),
    translate(language, "crane.chip3"),
    translate(language, "crane.chip4"),
  ];
}

export function createMockAsker(
  guides: Guide[],
  translate: CraneTranslator,
) {
  return async function askCrane(request: CraneRequest): Promise<CraneResult> {
    await new Promise((resolve) => setTimeout(resolve, 1200));

    if (!craneConfig.useMock) {
      throw new Error("The Crane route handler is not available in this stage.");
    }

    const errorCode = getErrorCode(request.message);
    if (errorCode) {
      return { code: errorCode };
    }

    const guide = findGuide(request.message, guides);
    if (!guide) {
      const isAdministrative = administrativeTerms.some((term) =>
        normalize(request.message).includes(normalize(term)),
      );
      const kind = isAdministrative ? "notcovered" : "offtopic";
      return {
        kind,
        text: translate(request.lang, `crane.answer.${kind}`),
        sources: [],
        ...(kind === "offtopic"
          ? {
              suggestedQuestions: getOffTopicQuestions(
                request.lang,
                translate,
              ),
            }
          : {}),
      };
    }

    const topic = findTopic(request.message);
    if (!topic) {
      return {
        kind: "notcovered",
        text: translate(request.lang, "crane.answer.notcovered"),
        sources: [],
      };
    }

    const section = guide.sections[topic.section];
    const status = getStatus(guide);
    const source = {
      slug: guide.slug,
      title: guide.title,
      status,
      lastVerified: getLastVerified(guide),
    };

    if (section.status !== "verified") {
      return {
        kind: "unverified",
        text: translate(request.lang, "crane.answer.unverified", {
          topic: topic.label,
        }),
        topic: topic.label,
        sources: [source],
        suggestedQuestions: getUnverifiedQuestions(request.lang, translate),
      };
    }

    return {
      kind: "answer",
      text: section.items.join("\n"),
      topic: topic.label,
      sources: [source],
    };
  };
}
