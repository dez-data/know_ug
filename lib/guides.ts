import applyNationalId from "@/content/guides/apply-national-id.json";
import applyPassport from "@/content/guides/apply-passport.json";
import registerBusinessName from "@/content/guides/register-business-name.json";
import prepareOfficeVisit from "@/content/guides/prepare-office-visit.json";
import readInYourLanguage from "@/content/guides/read-in-your-language.json";

export const guideSectionKeys = [
  "bring",
  "fees",
  "where",
  "time",
  "rejection",
] as const;

export type GuideSectionKey = (typeof guideSectionKeys)[number];
export type GuideKind = "process" | "general";
export type GuideStatus = "verified" | "partial" | "unverified";

export type GuideSource = {
  label: string;
  url: string;
  type: "official" | "secondary";
  accessed: string;
};

export type GuideSection = {
  status: "unverified" | "verified";
  items: string[];
  sources: GuideSource[];
  lastVerified: string | null;
  verifiedBy: string | null;
};

export type Guide = {
  slug: string;
  kind: GuideKind;
  title: string;
  agency: string;
  category: string;
  summary: string;
  readMinutes: number;
  sections: Record<GuideSectionKey, GuideSection>;
};

type DraftSection = {
  items: string[];
  sources: GuideSource[];
  conflicts: string[];
};

type GuideFile = Guide & {
  draft: {
    collectedOn: string | null;
    sections: Record<GuideSectionKey, DraftSection>;
  };
  _todo?: string;
};

const guideFiles: GuideFile[] = [
  applyNationalId as GuideFile,
  applyPassport as GuideFile,
  registerBusinessName as GuideFile,
  prepareOfficeVisit as GuideFile,
  readInYourLanguage as GuideFile,
];

function publicGuide(file: GuideFile): Guide {
  return {
    slug: file.slug,
    kind: file.kind,
    title: file.title,
    agency: file.agency,
    category: file.category,
    summary: file.summary,
    readMinutes: file.readMinutes,
    sections: file.sections,
  };
}

export function getAllGuides(): Guide[] {
  return guideFiles.map(publicGuide);
}

export function getGuide(slug: string): Guide | undefined {
  return getAllGuides().find((guide) => guide.slug === slug);
}

export function getGuideStatus(guide: Guide): GuideStatus {
  const verifiedCount = guideSectionKeys.filter(
    (key) => guide.sections[key].status === "verified",
  ).length;

  if (verifiedCount === guideSectionKeys.length) {
    return "verified";
  }

  return verifiedCount > 0 ? "partial" : "unverified";
}

export function getAdjacentGuides(slug: string): {
  previous: Guide | null;
  next: Guide | null;
} {
  const guides = getAllGuides();
  const index = guides.findIndex((guide) => guide.slug === slug);

  return {
    previous: index > 0 ? guides[index - 1] : null,
    next: index >= 0 && index < guides.length - 1 ? guides[index + 1] : null,
  };
}

export function getDerivedSources(guide: Guide): {
  sources: GuideSource[];
  lastVerified: string | null;
} {
  const verifiedSections = guideSectionKeys
    .map((key) => guide.sections[key])
    .filter((section) => section.status === "verified");
  const sources = verifiedSections.flatMap((section) => section.sources);
  const dates = verifiedSections
    .map((section) => section.lastVerified)
    .filter((date): date is string => date !== null)
    .sort();

  return {
    sources,
    lastVerified: dates.at(-1) ?? null,
  };
}

export function formatDate(date: string, locale = "en-GB"): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(
    new Date(`${date}T00:00:00.000Z`),
  );
}
