import applyNationalId from "@/content/guides/apply-national-id.json";
import applyPassport from "@/content/guides/apply-passport.json";
import registerBusinessName from "@/content/guides/register-business-name.json";
import prepareOfficeVisit from "@/content/guides/prepare-office-visit.json";
import readInYourLanguage from "@/content/guides/read-in-your-language.json";
import type { GuideSectionKey } from "@/lib/guide-sections";

export { formatDate } from "@/lib/format-date";
export { guideSectionKeys } from "@/lib/guide-sections";
export {
  getDerivedSources,
  getGuideStatus,
} from "@/lib/guide-verification";
export type { GuideSectionKey } from "@/lib/guide-sections";
export type { GuideStatus } from "@/lib/guide-verification";
export type GuideKind = "process" | "general";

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
  reviewDueDate: string | null;
};

export type Guide = {
  slug: string;
  listed: boolean;
  updatedOn: string;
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
  notes: string;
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
    listed: file.listed,
    updatedOn: file.updatedOn,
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
  return getAllGuidesIncludingUnlisted().filter((guide) => guide.listed);
}

export function getAllGuidesIncludingUnlisted(): Guide[] {
  return guideFiles.map(publicGuide);
}

export function getGuide(slug: string): Guide | undefined {
  return getAllGuides().find((guide) => guide.slug === slug);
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
