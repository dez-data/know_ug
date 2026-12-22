export type ReadinessCounts = { total: number; reviewed: number; missing: number; stale: number };

export function readinessDecision(counts: ReadinessCounts, maintainers: readonly string[], handle: string, reason = "") {
  if (!maintainers.includes(handle)) return { allowed: false, ready: false, reason: "Only maintainers may change language readiness." };
  if (counts.total > 0 && counts.reviewed === counts.total) return { allowed: true, ready: true, reason: "" };
  if (reason.trim()) return { allowed: true, ready: true, reason: reason.trim(), overridden: true };
  return { allowed: false, ready: false, reason: "Language is incomplete; a written override reason is required." };
}
