import { formatTemplate } from "@/lib/format-template";
import {
  getDerivedSources,
  getGuideStatus,
} from "@/lib/guide-verification";
import type { Guide } from "@/lib/guides";
import type { GuideSectionKey } from "@/lib/guide-sections";
import type { Language } from "@/lib/languages";
import type { CraneResponse } from "@/lib/crane/types";

export type CraneLoadedStrings = Record<string, string>;

const sectionIntroKeys: Record<GuideSectionKey, string> = {
  bring: "crane.answer.intro.bring",
  fees: "crane.answer.intro.fees",
  where: "crane.answer.intro.where",
  time: "crane.answer.intro.time",
  rejection: "crane.answer.intro.rejection",
};

function requireString(strings: CraneLoadedStrings, key: string): string {
  const value = strings[key];
  if (typeof value !== "string") {
    throw new Error(`Missing Crane composition string "${key}".`);
  }
  return value;
}

function getSuggestedQuestions(strings: CraneLoadedStrings): string[] {
  return [
    requireString(strings, "crane.answer.q1"),
    requireString(strings, "crane.answer.q2"),
    requireString(strings, "crane.answer.q3"),
  ];
}

export function composeCraneResponse({
  guide,
  section,
  lang,
  strings,
  translatedTitle,
  translatedItems,
}: {
  guide: Guide;
  section: GuideSectionKey;
  lang: Language;
  strings: CraneLoadedStrings;
  translatedTitle?: string;
  translatedItems?: string[];
}): CraneResponse {
  const sectionData = guide.sections[section];
  const { lastVerified } = getDerivedSources(guide);
  const guideTitle =
    lang === "en" ? guide.title : translatedTitle ?? guide.title;
  const source = {
    slug: guide.slug,
    title: guideTitle,
    status: getGuideStatus(guide),
    lastVerified,
  };

  if (sectionData.status !== "verified") {
    const topic = requireString(strings, `crane.topic.${section}`);
    return {
      kind: "unverified",
      text: formatTemplate(requireString(strings, "crane.answer.unverified"), {
        topic,
      }),
      topic,
      sources: [source],
      suggestedQuestions: getSuggestedQuestions(strings),
    };
  }

  const items = sectionData.items.map(
    (item, index) =>
      lang === "en" ? item : translatedItems?.[index] || item,
  );
  return {
    kind: "answer",
    text: formatTemplate(requireString(strings, sectionIntroKeys[section]), {
      guide: guideTitle,
    }),
    items,
    sources: [source],
  };
}
