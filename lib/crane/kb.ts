import "server-only";

import acholi from "@/content/kb/ach.json";
import english from "@/content/kb/en.json";
import luganda from "@/content/kb/lug.json";
import runyankole from "@/content/kb/nyn.json";
import type { Language } from "@/lib/languages";
import type {
  KnowledgeBaseChunk,
  KnowledgeBaseFile,
  KnowledgeCoverage,
} from "@/scripts/build-kb";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isKnowledgeBaseChunk(value: unknown): value is KnowledgeBaseChunk {
  if (!isRecord(value) || typeof value.id !== "string") {
    return false;
  }
  if ("section" in value) {
    return (
      typeof value.guide === "string" &&
      typeof value.guideTitle === "string" &&
      typeof value.section === "string" &&
      typeof value.heading === "string" &&
      Array.isArray(value.items) &&
      value.items.every((item) => typeof item === "string") &&
      typeof value.text === "string" &&
      typeof value.lastVerified === "string" &&
      Array.isArray(value.sources) &&
      typeof value.sourceHash === "string" &&
      typeof value.lang === "string"
    );
  }
  return (
    typeof value.title === "string" &&
    typeof value.agency === "string" &&
    typeof value.category === "string" &&
    typeof value.summary === "string"
  );
}

function isKnowledgeCoverage(value: unknown): value is KnowledgeCoverage {
  if (!isRecord(value)) {
    return false;
  }
  return Object.values(value).every((guide) => {
    if (
      !isRecord(guide) ||
      typeof guide.title !== "string" ||
      typeof guide.agency !== "string" ||
      !isRecord(guide.sections)
    ) {
      return false;
    }
    return Object.values(guide.sections).every(
      (section) =>
        isRecord(section) &&
        (section.status === "verified" || section.status === "unverified"),
    );
  });
}

function parseKnowledgeBase(
  value: unknown,
  language: Language,
): KnowledgeBaseFile {
  if (
    !isRecord(value) ||
    typeof value.kbVersion !== "string" ||
    typeof value.generatedOn !== "string" ||
    !Array.isArray(value.chunks) ||
    !value.chunks.every(isKnowledgeBaseChunk) ||
    !isKnowledgeCoverage(value.coverage)
  ) {
    throw new Error(`content/kb/${language}.json: invalid knowledge base.`);
  }
  return {
    kbVersion: value.kbVersion,
    generatedOn: value.generatedOn,
    chunks: value.chunks,
    coverage: value.coverage,
  };
}

const knowledgeBases: Record<Language, KnowledgeBaseFile> = {
  en: parseKnowledgeBase(english, "en"),
  lug: parseKnowledgeBase(luganda, "lug"),
  nyn: parseKnowledgeBase(runyankole, "nyn"),
  ach: parseKnowledgeBase(acholi, "ach"),
};

export function getKnowledgeBase(lang: Language): KnowledgeBaseFile {
  return knowledgeBases[lang];
}

export function getCoverage(lang: Language): KnowledgeCoverage {
  return getKnowledgeBase(lang).coverage;
}
