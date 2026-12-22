export type CoverageRow = { key: string; status: "missing" | "machine" | "edited" | "reviewed" | "stale"; english: string };
export type Coverage = { translated: number; edited: number; reviewed: number; missingOrStale: CoverageRow[] };

export function calculateCoverage(rows: readonly CoverageRow[]): Coverage {
  const translated = rows.filter((row) => row.status !== "missing" && row.status !== "stale").length;
  const edited = rows.filter((row) => row.status === "edited").length;
  const reviewed = rows.filter((row) => row.status === "reviewed").length;
  const missingOrStale = rows.filter((row) => row.status === "missing" || row.status === "stale");
  return { translated, edited, reviewed, missingOrStale };
}

export function coveragePercent(count: number, total: number): number {
  return total === 0 ? 100 : Math.round((count / total) * 100);
}
