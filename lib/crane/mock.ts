import { composeCraneResponse } from "@/lib/crane/compose";
import { craneConfig } from "@/lib/crane/config";
import { matchCraneIntent } from "@/lib/crane/intents";
import {
  containsLikelyPersonalData,
  createPrivacyResponse,
} from "@/lib/crane/privacy";
import type {
  CraneErrorCode,
  CraneLanguage,
  CraneRequest,
  CraneResult,
} from "@/lib/crane/types";
import type { CraneStringKey } from "@/lib/crane/strings-types";
import type { Guide } from "@/lib/guides";
import { guideSectionKeys } from "@/lib/guide-sections";

type CraneTranslator = (
  language: CraneLanguage,
  key: CraneStringKey,
  vars?: Record<string, string | number>,
) => string;

function getErrorCode(message: string): CraneErrorCode | undefined {
  if (message.length > craneConfig.maxQuestionLength) {
    return "toolong";
  }
  const triggers: Record<string, CraneErrorCode> = {
    "/offline": "offline",
    "/ratelimit": "ratelimit",
    "/unavailable": "unavailable",
  };
  return triggers[message.trim().toLowerCase()];
}

function getCompositionStrings(
  language: CraneLanguage,
  translate: CraneTranslator,
): Record<string, string> {
  const keys = [
    "crane.answer.unverified",
    "crane.answer.q1",
    "crane.answer.q2",
    "crane.answer.q3",
    ...guideSectionKeys.map((section) => `crane.topic.${section}`),
    ...guideSectionKeys.map((section) => `crane.answer.intro.${section}`),
  ];
  return Object.fromEntries(
    keys.map((key) => [
      key,
      translate(language, key as CraneStringKey),
    ]),
  );
}

export function createMockAsker(
  guides: Guide[],
  translate: CraneTranslator,
) {
  return async function askCrane(request: CraneRequest): Promise<CraneResult> {
    await new Promise((resolve) => setTimeout(resolve, 1200));

    if (!craneConfig.useMock) {
      throw new Error("The Crane mock is not enabled.");
    }

    const errorCode = getErrorCode(request.message);
    if (errorCode) {
      return { code: errorCode };
    }
    if (containsLikelyPersonalData(request.message)) {
      return createPrivacyResponse(translate(request.lang, "crane.privacy"));
    }

    const matched = request.intent
      ? {
          kind: "matched" as const,
          slug: request.intent.slug,
          section: request.intent.section,
        }
      : matchCraneIntent(request.message, guides, request.context?.slug);

    if (matched.kind === "matched") {
      const guide = guides.find(({ slug }) => slug === matched.slug);
      if (!guide) {
        return { code: "unavailable" };
      }
      return composeCraneResponse({
        guide,
        section: matched.section,
        lang: request.lang,
        strings: getCompositionStrings(request.lang, translate),
      });
    }

    if (matched.kind === "clarify") {
      const guide = guides.find(({ slug }) => slug === matched.slug);
      if (!guide) {
        return { code: "unavailable" };
      }
      return {
        kind: "clarify",
        text: translate(request.lang, "crane.answer.clarify", {
          guide: guide.title,
        }),
        sources: [],
        chips: guideSectionKeys.map((section) => ({
          labelKey: translate(request.lang, `crane.topic.${section}`),
          intent: { slug: guide.slug, section },
        })),
      };
    }

    if (matched.kind === "whichGuide") {
      return {
        kind: "whichGuide",
        text: translate(request.lang, "crane.answer.whichGuide"),
        sources: [],
        chips: guides
          .filter(({ kind }) => kind === "process")
          .map((guide) => ({
            labelKey: guide.title,
            intent: { slug: guide.slug, section: matched.section },
          })),
      };
    }

    return {
      kind: matched.kind,
      text: translate(request.lang, `crane.answer.${matched.kind}`),
      sources: [],
      ...(matched.kind === "offtopic"
        ? {
            suggestedQuestions: [
              translate(request.lang, "crane.chip1"),
              translate(request.lang, "crane.chip2"),
              translate(request.lang, "crane.chip3"),
              translate(request.lang, "crane.chip4"),
            ],
          }
        : {}),
    };
  };
}
