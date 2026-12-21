import { getDerivedSources, getGuideStatus } from "@/lib/guide-verification";
import { guideSectionKeys, type GuideSectionKey } from "@/lib/guide-sections";
import type { Guide } from "@/lib/guides";

export type TicketTag = "verified" | "partial" | "sample";

export type TicketData = {
  tag: TicketTag;
  lastVerified: string | null;
  rows: Record<GuideSectionKey | "source", "verified" | "unverified">;
};

export function getTicketData(
  guide: Guide | undefined,
): TicketData {
  if (!guide) {
    return {
      tag: "sample",
      lastVerified: null,
      rows: {
        bring: "unverified",
        fees: "unverified",
        where: "unverified",
        time: "unverified",
        rejection: "unverified",
        source: "unverified",
      },
    };
  }

  const status = getGuideStatus(guide);
  const rows = Object.fromEntries(
    guideSectionKeys.map((key) => [key, guide.sections[key].status]),
  ) as Record<GuideSectionKey, "verified" | "unverified">;
  const sourceVerified = guideSectionKeys.some(
    (key) => guide.sections[key].status === "verified",
  );

  return {
    tag:
      status === "verified"
        ? "verified"
        : status === "partial"
          ? "partial"
          : "sample",
    lastVerified: getDerivedSources(guide).lastVerified,
    rows: {
      ...rows,
      source: sourceVerified ? "verified" : "unverified",
    },
  };
}
