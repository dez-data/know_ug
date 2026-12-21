import { describe, expect, it } from "vitest";
import { getSiteStatus } from "@/lib/site-status";
import type { Guide } from "@/lib/guides";

function guide(
  slug: string,
  listed: boolean,
  verified: boolean,
): Guide {
  const section = {
    status: verified ? ("verified" as const) : ("unverified" as const),
    items: [],
    sources: [],
    lastVerified: null,
    verifiedBy: null,
    reviewDueDate: null,
  };
  return {
    slug,
    listed,
    updatedOn: "2026-01-01",
    kind: "process",
    title: slug,
    agency: "Agency",
    category: "Category",
    summary: "Summary",
    readMinutes: 4,
    sections: {
      bring: section,
      fees: { ...section },
      where: { ...section },
      time: { ...section },
      rejection: { ...section },
    },
  };
}

describe("getSiteStatus", () => {
  it("finds verified content only in listed guides", () => {
    expect(getSiteStatus([guide("listed", true, false), guide("hidden", false, true)])).toEqual({
      anyVerifiedContent: false,
    });
    expect(getSiteStatus([guide("listed", true, true)])).toEqual({
      anyVerifiedContent: true,
    });
  });
});
