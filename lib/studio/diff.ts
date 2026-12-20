import "server-only";

export type DiffText = { title: string; lines: string[] };

function json(text: string | null): Record<string, unknown> | null {
  if (text === null) return null;
  return JSON.parse(text) as Record<string, unknown>;
}

function formatValue(value: unknown): string {
  if (typeof value === "string") return value;
  if (value === null || value === undefined) return "(none)";
  if (Array.isArray(value)) return value.length ? value.map(formatValue).join("; ") : "(none)";
  return JSON.stringify(value);
}

function textList(value: unknown): string[] {
  return Array.isArray(value) ? value.map((item) => typeof item === "string" ? item : formatValue(item)) : [];
}

function listDiff(before: unknown, after: unknown): { added: string[]; removed: string[]; changed: string[] } {
  const oldItems = textList(before);
  const newItems = textList(after);
  return {
    added: newItems.filter((item) => !oldItems.includes(item)),
    removed: oldItems.filter((item) => !newItems.includes(item)),
    changed: newItems.filter((item, index) => oldItems[index] !== undefined && oldItems[index] !== item),
  };
}

export function renderDiff(itemId: string, before: Record<string, string | null>, after: Record<string, string | null>): DiffText[] {
  if (itemId.startsWith("guide:")) {
    const guideFile = Object.keys(after).find((file) => /^content\/guides\/[^/]+\.json$/.test(file));
    if (!guideFile) return [{ title: "Guide", lines: ["Only translation files changed."] }];
    const oldGuide = json(before[guideFile]);
    const newGuide = json(after[guideFile]);
    if (!oldGuide) {
      const data = newGuide ?? {};
      const sections = (data.sections as Record<string, unknown> | undefined) ?? {};
      return [{ title: "New guide", lines: [
        `Title: ${formatValue(data.title)}.`,
        `Live sections: ${Object.keys(sections).length}; draft sections: ${Object.keys((data.draft as { sections?: unknown } | undefined)?.sections ?? {}).length}.`,
        `Live items: ${Object.values(sections).reduce((count: number, section) => count + textList((section as { items?: unknown }).items).length, 0)}.`,
      ] }];
    }
    if (!newGuide) return [{ title: "Guide", lines: ["The guide was deleted."] }];
    const output: DiffText[] = [];
    const metadataKeys = ["title", "agency", "category", "summary", "readMinutes", "kind", "listed", "updatedOn"];
    const metadata = metadataKeys.filter((key) => JSON.stringify(oldGuide[key]) !== JSON.stringify(newGuide[key]))
      .map((key) => `${key}: ${formatValue(oldGuide[key])} -> ${formatValue(newGuide[key])}`);
    output.push({ title: "Metadata", lines: metadata.length ? metadata : ["No metadata changes."] });
    const keys = ["bring", "fees", "where", "time", "rejection"];
    for (const key of keys) {
      const oldLive = (oldGuide.sections as Record<string, unknown> | undefined)?.[key] as Record<string, unknown> | undefined;
      const newLive = (newGuide.sections as Record<string, unknown> | undefined)?.[key] as Record<string, unknown> | undefined;
      const oldDraft = ((oldGuide.draft as { sections?: Record<string, unknown> } | undefined)?.sections ?? {})[key] as Record<string, unknown> | undefined;
      const newDraft = ((newGuide.draft as { sections?: Record<string, unknown> } | undefined)?.sections ?? {})[key] as Record<string, unknown> | undefined;
      const lines: string[] = [];
      if (JSON.stringify(oldLive?.items) !== JSON.stringify(newLive?.items)) lines.push(`Live items: ${describeList(oldLive?.items, newLive?.items)}.`);
      if (oldLive?.status !== newLive?.status) lines.push(`Status: ${formatValue(oldLive?.status)} -> ${formatValue(newLive?.status)}.`);
      if (JSON.stringify(oldDraft?.items) !== JSON.stringify(newDraft?.items)) lines.push(`Draft items: ${describeList(oldDraft?.items, newDraft?.items)}.`);
      if (JSON.stringify(oldLive?.sources) !== JSON.stringify(newLive?.sources) || JSON.stringify(oldDraft?.sources) !== JSON.stringify(newDraft?.sources)) lines.push("Sources changed.");
      if (JSON.stringify(oldLive) !== JSON.stringify(newLive) && JSON.stringify(oldLive?.conflicts) !== JSON.stringify(newLive?.conflicts)) lines.push("Conflicts changed.");
      if (JSON.stringify(oldDraft?.conflicts) !== JSON.stringify(newDraft?.conflicts)) lines.push("Draft conflicts changed.");
      if (oldDraft?.notes !== newDraft?.notes) lines.push(`Notes: ${formatValue(oldDraft?.notes)} -> ${formatValue(newDraft?.notes)}.`);
      if (lines.length) output.push({ title: `${key} section`, lines });
    }
    return output;
  }

  const output: DiffText[] = [];
  for (const [file, oldText] of Object.entries(before)) {
    const newText = after[file];
    if (file.endsWith(".json") && (oldText !== null || newText !== null)) {
      const oldData = json(oldText);
      const newData = json(newText);
      if (oldData && newData) {
        const keys = new Set([...Object.keys(oldData), ...Object.keys(newData)]);
        const lines: string[] = [];
        for (const key of keys) {
          if (JSON.stringify(oldData[key]) !== JSON.stringify(newData[key])) {
            lines.push(`${key}: ${formatValue(oldData[key])} -> ${formatValue(newData[key])}.`);
          }
        }
        output.push({ title: file, lines: lines.length ? lines : ["No string changes."] });
      } else if (!oldData && newData) {
        output.push({ title: file, lines: [`New file with ${Object.keys(newData).length} entries.`] });
      } else {
        output.push({ title: file, lines: ["File deleted."] });
      }
    }
  }
  return output;
}

export function renderPullRequestBody(itemId: string, before: Record<string, string | null>, after: Record<string, string | null>): string {
  const sections = renderDiff(itemId,before,after);
  const lines = ["## Content changes",""];
  for (const section of sections) {
    lines.push(`### ${section.title}`);
    for (const line of section.lines) lines.push(`- ${line}`);
    lines.push("");
  }
  lines.push("<details><summary>Technical details</summary>");
  lines.push("");
  lines.push("Technical JSON is available in Studio's change details.");
  lines.push("");
  lines.push("</details>");
  return lines.join("\n");
}

function describeList(before: unknown, after: unknown): string {
  const diff = listDiff(before, after);
  const parts: string[] = [];
  if (diff.added.length) parts.push(`added ${diff.added.map((v) => `"${v}"`).join(", ")}`);
  if (diff.removed.length) parts.push(`removed ${diff.removed.map((v) => `"${v}"`).join(", ")}`);
  if (diff.changed.length) parts.push(`changed ${diff.changed.map((v) => `"${v}"`).join(", ")}`);
  return parts.join("; ") || "changed";
}
