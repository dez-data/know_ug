import { describe, expect, it } from "vitest";
import type { Guide } from "@/lib/guides";
import { getTicketData } from "@/lib/ticket-data";

function fixture(statuses: ("verified" | "unverified")[]): Guide {
  const keys = ["bring", "fees", "where", "time", "rejection"] as const;
  return {
    slug: "fixture",
    listed: true,
    updatedOn: "2026-01-01",
    kind: "process",
    title: "Fixture",
    agency: "Agency",
    category: "Category",
    summary: "Summary",
    readMinutes: 4,
    sections: Object.fromEntries(
      keys.map((key, index) => [
        key,
        {
          status: statuses[index],
          items: [],
          sources: [],
          lastVerified: statuses[index] === "verified" ? `2026-0${index + 1}-01` : null,
          verifiedBy: null,
          reviewDueDate: null,
        },
      ]),
    ) as unknown as Guide["sections"],
  };
}

describe("getTicketData", () => {
  it("maps no, partial, and full verification", () => {
    expect(getTicketData(fixture(["unverified", "unverified", "unverified", "unverified", "unverified"])).tag).toBe("sample");
    expect(getTicketData(fixture(["verified", "unverified", "unverified", "unverified", "unverified"])).tag).toBe("partial");
    expect(getTicketData(fixture(["verified", "verified", "verified", "verified", "verified"])).tag).toBe("verified");
  });
});
