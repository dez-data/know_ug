import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import englishUi from "@/content/ui/en.json";
import {
  guideSectionKeys,
  type GuideSectionKey,
} from "@/lib/guide-sections";
import type { Guide, GuideSource } from "@/lib/guides";
import { languages, type Language } from "@/lib/languages";
import { sourceHash } from "@/lib/translation/hash";
import type { TranslationEntry } from "@/lib/translation/types";

export type TranslationCatalog = {
  ui: unknown;
  guides: Record<string, unknown>;
};

type SectionChunk = {
  id: string;
  guide: string;
  guideTitle: string;
  section: GuideSectionKey;
  heading: string;
  items: string[];
  text: string;
  lastVerified: string;
  sources: Array<Pick<GuideSource, "label" | "url">>;
  sourceHash: string;
  lang: Language;
};

type OverviewChunk = {
  id: string;
  title: string;
  agency: string;
  category: string;
  summary: string;
};

export type KnowledgeBaseChunk = SectionChunk | OverviewChunk;

export type KnowledgeCoverage = Record<
  string,
  {
    title: string;
    agency: string;
    sections: Record<GuideSectionKey, { status: "verified" | "unverified" }>;
  }
>;

export type KnowledgeBaseFile = {
  kbVersion: string;
  generatedOn: string;
  chunks: KnowledgeBaseChunk[];
  coverage: KnowledgeCoverage;
};

const headingKeys: Record<GuideSectionKey, keyof typeof englishUi> = {
  bring: "six.bring",
  fees: "six.fees",
  where: "six.where",
  time: "six.time",
  rejection: "six.rejection",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function freshTranslation(
  value: unknown,
  english: string,
): Pick<TranslationEntry, "text"> | undefined {
  if (
    !isRecord(value) ||
    typeof value.text !== "string" ||
    typeof value.sourceHash !== "string" ||
    value.sourceHash !== sourceHash(english) ||
    (value.status !== "machine" && value.status !== "edited" && value.status !== "reviewed") ||
    value.status !== "reviewed" ||
    value.needsReview !== false
  ) {
    return undefined;
  }
  return { text: value.text };
}

function getUiText(
  catalog: TranslationCatalog,
  key: keyof typeof englishUi,
  language: Language,
): string | undefined {
  if (language === "en" || !isRecord(catalog.ui)) {
    return language === "en" ? englishUi[key] : undefined;
  }
  return freshTranslation(catalog.ui[key], englishUi[key])?.text;
}

function getGuideText(
  catalog: TranslationCatalog,
  guide: Guide,
  field: "title" | "agency" | "category" | "summary",
  language: Language,
): string {
  if (language === "en") {
    return guide[field];
  }
  const file = catalog.guides[guide.slug];
  return (
    (isRecord(file)
      ? freshTranslation(file[field], guide[field])?.text
      : undefined) ?? guide[field]
  );
}

function sectionItemTranslation(
  catalog: TranslationCatalog,
  guide: Guide,
  section: GuideSectionKey,
  index: number,
  language: Language,
): string | undefined {
  if (language === "en") {
    return guide.sections[section].items[index];
  }
  const file = catalog.guides[guide.slug];
  if (!isRecord(file) || !isRecord(file.sections)) {
    return undefined;
  }
  const translations = file.sections[section];
  if (!isRecord(translations)) {
    return undefined;
  }
  return freshTranslation(
    translations[String(index)],
    guide.sections[section].items[index],
  )?.text;
}

function buildLanguageKnowledgeBase(
  language: Language,
  guides: Guide[],
  catalog: TranslationCatalog,
  generatedOn: string,
): KnowledgeBaseFile {
  const listedGuides = guides
    .filter((guide) => guide.listed)
    .sort((left, right) => left.slug.localeCompare(right.slug));
  const chunks: KnowledgeBaseChunk[] = [];
  const coverage: KnowledgeCoverage = {};

  for (const guide of listedGuides) {
    const sections = Object.fromEntries(
      guideSectionKeys.map((key) => [
        key,
        { status: guide.sections[key].status },
      ]),
    ) as KnowledgeCoverage[string]["sections"];
    coverage[guide.slug] = {
      title: getGuideText(catalog, guide, "title", language),
      agency: getGuideText(catalog, guide, "agency", language),
      sections,
    };

    const verifiedSections = guideSectionKeys.filter(
      (key) => guide.sections[key].status === "verified",
    );
    if (verifiedSections.length > 0) {
      chunks.push({
        id: `${guide.slug}:overview`,
        title: getGuideText(catalog, guide, "title", language),
        agency: getGuideText(catalog, guide, "agency", language),
        category: getGuideText(catalog, guide, "category", language),
        summary: getGuideText(catalog, guide, "summary", language),
      });
    }

    for (const sectionKey of verifiedSections) {
      const section = guide.sections[sectionKey];
      if (!section.lastVerified) {
        throw new Error(
          `${guide.slug}.${sectionKey}: verified section is missing lastVerified.`,
        );
      }
      const englishHeading = englishUi[headingKeys[sectionKey]];
      const translatedHeading = getUiText(
        catalog,
        headingKeys[sectionKey],
        language,
      );
      const translatedItems = section.items.map((_, index) =>
        sectionItemTranslation(catalog, guide, sectionKey, index, language),
      );
      const useTranslation =
        language !== "en" &&
        translatedHeading !== undefined &&
        translatedItems.every(
          (item): item is string => item !== undefined,
        );
      const heading = useTranslation
        ? translatedHeading
        : englishHeading;
      const items = useTranslation
        ? translatedItems
        : section.items;
      const text = [heading, ...items].join("\n");
      chunks.push({
        id: `${guide.slug}:${sectionKey}`,
        guide: guide.slug,
        guideTitle: useTranslation
          ? getGuideText(catalog, guide, "title", language)
          : guide.title,
        section: sectionKey,
        heading,
        items,
        text,
        lastVerified: section.lastVerified,
        sources: section.sources.map(({ label, url }) => ({ label, url })),
        sourceHash: sourceHash([englishHeading, ...section.items].join("\n")),
        lang: useTranslation ? language : "en",
      });
    }
  }

  const content = { chunks, coverage };
  return {
    kbVersion: createHash("sha256")
      .update(JSON.stringify(content), "utf8")
      .digest("hex"),
    generatedOn,
    ...content,
  };
}

export function buildKnowledgeBases(
  guides: Guide[],
  catalogs: Record<Language, TranslationCatalog>,
  generatedOn: string,
): Record<Language, KnowledgeBaseFile> {
  return Object.fromEntries(
    languages.map((language) => [
      language,
      buildLanguageKnowledgeBase(
        language,
        guides,
        catalogs[language],
        generatedOn,
      ),
    ]),
  ) as Record<Language, KnowledgeBaseFile>;
}

function readJson(path: string): unknown {
  if (!existsSync(path)) {
    return {};
  }
  return JSON.parse(readFileSync(path, "utf8")) as unknown;
}

function loadGuides(): Guide[] {
  const directory = join(process.cwd(), "content", "guides");
  return readdirSync(directory)
    .filter((filename) => filename.endsWith(".json"))
    .sort()
    .map((filename) => {
      const path = join(directory, filename);
      const guide = JSON.parse(readFileSync(path, "utf8")) as Guide;
      if (guide.slug !== basename(filename, ".json")) {
        throw new Error(`${path}: guide slug does not match its filename.`);
      }
      return guide;
    });
}

function loadCatalogs(guides: Guide[]): Record<Language, TranslationCatalog> {
  return Object.fromEntries(
    languages.map((language) => {
      const directory = join(
        process.cwd(),
        "content",
        "translations",
        language,
      );
      const guideTranslations: Record<string, unknown> = {};
      for (const guide of guides) {
        if (guide.listed) {
          guideTranslations[guide.slug] = readJson(
            join(directory, "guides", `${guide.slug}.json`),
          );
        }
      }
      return [
        language,
        {
          ui: readJson(join(directory, "ui.json")),
          guides: guideTranslations,
        },
      ];
    }),
  ) as Record<Language, TranslationCatalog>;
}

function run(): void {
  const guides = loadGuides();
  const knowledgeBases = buildKnowledgeBases(
    guides,
    loadCatalogs(guides),
    new Date().toISOString(),
  );
  const outputDirectory = join(process.cwd(), "content", "kb");
  mkdirSync(outputDirectory, { recursive: true });
  for (const language of languages) {
    writeFileSync(
      join(outputDirectory, `${language}.json`),
      `${JSON.stringify(knowledgeBases[language], null, 2)}\n`,
      "utf8",
    );
    console.log(
      `${language}: ${knowledgeBases[language].chunks.length} chunk(s), ${Object.keys(knowledgeBases[language].coverage).length} listed guide(s).`,
    );
  }
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  run();
}
