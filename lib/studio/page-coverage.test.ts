import { describe, expect, it } from "vitest";
import { calculateCoverage, coveragePercent } from "@/lib/studio/page-coverage";
import { getNoticeDecision } from "@/lib/translation-notices";

describe("page coverage", () => {
  it("calculates translated, edited and reviewed counts", () => {
    const coverage = calculateCoverage([
      { key:"a", english:"A", status:"reviewed" },
      { key:"b", english:"B", status:"edited" },
      { key:"c", english:"C", status:"missing" },
    ]);
    expect(coverage.translated).toBe(2);
    expect(coverage.edited).toBe(1);
    expect(coverage.reviewed).toBe(1);
    expect(coveragePercent(coverage.translated, 3)).toBe(67);
  });
  it("agrees with the shared notice logic", () => {
    const rows = [
      { key:"a", english:"A", status:"stale" as const },
      { key:"b", english:"B", status:"machine" as const },
    ];
    const coverage = calculateCoverage(rows);
    expect(getNoticeDecision(rows.map((row) => ({ ...row, text: row.english })))).toBe("missing");
    expect(coverage.missingOrStale).toHaveLength(1);
  });
});
