import { getAllGuides } from "@/lib/guides";

export type SiteStatus = {
  anyVerifiedContent: boolean;
};

export function getSiteStatus(
  guides = getAllGuides(),
): SiteStatus {
  return {
    anyVerifiedContent: guides
      .filter((guide) => guide.listed)
      .some((guide) =>
        Object.values(guide.sections).some(
          (section) => section.status === "verified",
        ),
      ),
  };
}
