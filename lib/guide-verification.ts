import { guideSectionKeys } from "@/lib/guide-sections";
import type { Guide, GuideSource } from "@/lib/guides";

export type GuideStatus = "verified" | "partial" | "unverified";

export function getGuideStatus(guide: Guide): GuideStatus {
  const verifiedCount = guideSectionKeys.filter(
    (key) => guide.sections[key].status === "verified",
  ).length;

  if (verifiedCount === guideSectionKeys.length) {
    return "verified";
  }

  return verifiedCount > 0 ? "partial" : "unverified";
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
