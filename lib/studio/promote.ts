export const sectionKeys = ["bring", "fees", "where", "time", "rejection"] as const;

export type DraftSection = { items: string[]; sources: Array<{ type: string; url: string }>; notes?: string };

export function addDays(date: Date, days: number): string {
  const copy = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy.toISOString().slice(0, 10);
}

export function canPromote(section: DraftSection, checked: string[], verifier: string, verifiers: string[], officialDomains: string[], today = new Date(), reviewDueDate?: string): string[] {
  const reasons: string[] = [];
  if (!section.items.length) reasons.push("Add at least one draft item.");
  if (section.items.some((item) => !checked.includes(item))) reasons.push("Every draft item must be checked.");
  if (!section.sources.some((source) => source.type === "official" && officialDomains.some((domain) => {
    try { const host = new URL(source.url).hostname; return host === domain || host.endsWith(`.${domain}`); } catch { return false; }
  }))) reasons.push("At least one official source must use an allowed domain.");
  if (!verifiers.includes(verifier)) reasons.push("The configured handle is not a verifier.");
  const due = reviewDueDate ?? addDays(today, 90);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) reasons.push("A valid review date is required.");
  return reasons;
}

export function promoteSection(section: DraftSection, handle: string, today: string, reviewDueDate: string): { live: Record<string, unknown>; draft: DraftSection } {
  return {
    live: { status: "verified", items: [...section.items], sources: section.sources, lastVerified: today, verifiedBy: handle, reviewDueDate },
    draft: { items: [], sources: [], notes: "" },
  };
}

export function takeDown(liveItems: string[], reason: string): { draftItems: string[]; notes: string; live: { status: "unverified"; items: never[] } } {
  if (!reason.trim()) throw new Error("A takedown reason is required.");
  return { draftItems: [...liveItems], notes: reason.trim(), live: { status: "unverified", items: [] } };
}
