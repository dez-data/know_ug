import "server-only";

import { getChange } from "./changes";

export type DiffText = { title: string; lines: string[] };

type JsonObject = Record<string, unknown>;

function parseJson(text: string | null): JsonObject | null {
  if (text === null) return null;
  try {
    const value = JSON.parse(text);
    return value && typeof value === "object" && !Array.isArray(value) ? value as JsonObject : null;
  } catch {
    return null;
  }
}

function formatValue(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (value === null || value === undefined) return "(none)";
  if (Array.isArray(value)) return value.length ? value.map(formatValue).join("; ") : "(none)";
  if (typeof value === "object") {
    const record = value as JsonObject;
    if (typeof record.text === "string") return record.text;
  }
  return JSON.stringify(value);
}

function itemText(value: unknown): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object") {
    const record = value as JsonObject;
    for (const key of ["text", "title", "label", "name"]) {
      if (typeof record[key] === "string") return record[key] as string;
    }
  }
  return formatValue(value);
}

function listValues(value: unknown): string[] {
  return Array.isArray(value) ? value.map(itemText) : [];
}

function listDiff(before: unknown, after: unknown): { added: string[]; removed: string[]; changed: string[] } {
  const oldItems = listValues(before);
  const newItems = listValues(after);
  const added = newItems.filter((item) => !oldItems.includes(item));
  const removed = oldItems.filter((item) => !newItems.includes(item));
  const changed: string[] = [];
  const sharedLength = Math.min(oldItems.length, newItems.length);
  for (let index = 0; index < sharedLength; index += 1) {
    if (oldItems[index] !== newItems[index] && !added.includes(oldItems[index]) && !removed.includes(newItems[index])) {
      changed.push(`${oldItems[index]} -> ${newItems[index]}`);
    }
  }
  return { added, removed, changed };
}

function describeList(label: string, before: unknown, after: unknown): string[] {
  const diff = listDiff(before, after);
  const lines: string[] = [];
  if (diff.added.length) lines.push(`${label} added: ${diff.added.join("; ")}`);
  if (diff.removed.length) lines.push(`${label} removed: ${diff.removed.join("; ")}`);
  if (diff.changed.length) lines.push(`${label} changed: ${diff.changed.join("; ")}`);
  return lines;
}

function sectionObject(parent: unknown, key: string): JsonObject | undefined {
  if (!parent || typeof parent !== "object") return undefined;
  const value = (parent as JsonObject)[key];
  return value && typeof value === "object" && !Array.isArray(value) ? value as JsonObject : undefined;
}

export function renderDiff(itemId: string, before: Record<string, string | null>, after: Record<string, string | null>): DiffText[] {
  if (itemId.startsWith("guide:")) {
    const guideFile = Object.keys(after).find((file) => /^content\/guides\/[^/]+\.json$/.test(file))
      ?? Object.keys(before).find((file) => /^content\/guides\/[^/]+\.json$/.test(file));
    if (!guideFile) {
      const output: DiffText[] = [];
      for (const [file, oldText] of Object.entries(before)) {
        const newText = after[file];
        if (/^content\/translations\/[^/]+\/(?:guides\/[^/]+|ui)\.json$/.test(file)) {
          output.push(...renderTranslationFile(file, oldText, newText));
        }
      }
      for (const [file, newText] of Object.entries(after)) {
        if (!(file in before) && /^content\/translations\/[^/]+\/(?:guides\/[^/]+|ui)\.json$/.test(file)) output.push(...renderTranslationFile(file, null, newText));
      }
      return output.length ? output : [{ title: "Guide", lines: ["Only translation files changed."] }];
    }

    const oldGuide = parseJson(before[guideFile]);
    const newGuide = parseJson(after[guideFile]);
    if (!oldGuide) {
      const data = newGuide ?? {};
      const liveSections = data.sections && typeof data.sections === "object" ? Object.values(data.sections as JsonObject) : [];
      const draftSections = sectionObject(data.draft, "sections");
      return [{ title: "New guide", lines: [
        `Title: ${formatValue(data.title)}.`,
        `Live sections: ${liveSections.length}; draft sections: ${draftSections ? Object.keys(draftSections).length : 0}.`,
        `Live items: ${liveSections.reduce<number>((count, section) => count + listValues((section as JsonObject)?.items).length, 0)}.`,
        `Draft items: ${draftSections ? Object.values(draftSections).reduce<number>((count, section) => count + listValues((section as JsonObject)?.items).length, 0) : 0}.`,
      ] }];
    }
    if (!newGuide) return [{ title: "Guide", lines: ["The guide was deleted."] }];

    const output: DiffText[] = [];
    const metadataKeys = ["slug", "title", "agency", "category", "summary", "readMinutes", "kind", "listed", "updatedOn"];
    const metadata = metadataKeys.filter((key) => JSON.stringify(oldGuide[key]) !== JSON.stringify(newGuide[key]))
      .map((key) => `${key}: ${formatValue(oldGuide[key])} -> ${formatValue(newGuide[key])}`);
    output.push({ title: "Metadata", lines: metadata.length ? metadata : ["No metadata changes."] });

    const oldSections = oldGuide.sections && typeof oldGuide.sections === "object" ? oldGuide.sections as JsonObject : {};
    const newSections = newGuide.sections && typeof newGuide.sections === "object" ? newGuide.sections as JsonObject : {};
    const oldDraftSections = sectionObject(oldGuide.draft, "sections") ?? {};
    const newDraftSections = sectionObject(newGuide.draft, "sections") ?? {};
    const keys = [...new Set([...Object.keys(oldSections), ...Object.keys(newSections), ...Object.keys(oldDraftSections), ...Object.keys(newDraftSections)])].sort();
    for (const key of keys) {
      const oldLive = sectionObject(oldSections, key);
      const newLive = sectionObject(newSections, key);
      const oldDraft = sectionObject(oldDraftSections, key);
      const newDraft = sectionObject(newDraftSections, key);
      const lines: string[] = [];
      lines.push(...describeList("Live items", oldLive?.items, newLive?.items));
      if (oldLive?.status !== newLive?.status) lines.push(`Live status: ${formatValue(oldLive?.status)} -> ${formatValue(newLive?.status)}.`);
      lines.push(...describeList("Draft items", oldDraft?.items, newDraft?.items));
      if (JSON.stringify(oldLive?.sources) !== JSON.stringify(newLive?.sources)) lines.push("Live sources changed.");
      if (JSON.stringify(oldDraft?.sources) !== JSON.stringify(newDraft?.sources)) lines.push("Draft sources changed.");
      if (JSON.stringify(oldLive?.conflicts) !== JSON.stringify(newLive?.conflicts)) lines.push("Live conflicts changed.");
      if (JSON.stringify(oldDraft?.conflicts) !== JSON.stringify(newDraft?.conflicts)) lines.push("Draft conflicts changed.");
      if (JSON.stringify(oldLive?.notes) !== JSON.stringify(newLive?.notes)) lines.push(`Live notes: ${formatValue(oldLive?.notes)} -> ${formatValue(newLive?.notes)}.`);
      if (JSON.stringify(oldDraft?.notes) !== JSON.stringify(newDraft?.notes)) lines.push(`Draft notes: ${formatValue(oldDraft?.notes)} -> ${formatValue(newDraft?.notes)}.`);
      if (lines.length) output.push({ title: `${key} section`, lines });
    }

    for (const [file, oldText] of Object.entries(before)) {
      if (file !== guideFile && /^content\/translations\/[^/]+\/(?:guides\/[^/]+|ui)\.json$/.test(file)) output.push(...renderTranslationFile(file, oldText, after[file]));
    }
    for (const [file, newText] of Object.entries(after)) {
      if (!(file in before) && /^content\/translations\/[^/]+\/(?:guides\/[^/]+|ui)\.json$/.test(file)) output.push(...renderTranslationFile(file, null, newText));
    }
    return output;
  }

  const output: DiffText[] = [];
  for (const [file, oldText] of Object.entries(before)) {
    if (/^content\/translations\/[^/]+\/(?:guides\/[^/]+|ui)\.json$/.test(file)) output.push(...renderTranslationFile(file, oldText, after[file]));
  }
  for (const [file, newText] of Object.entries(after)) {
    if (!(file in before) && /^content\/translations\/[^/]+\/(?:guides\/[^/]+|ui)\.json$/.test(file)) output.push(...renderTranslationFile(file, null, newText));
  }
  return output;
}

function renderTranslationFile(file: string, oldText: string | null, newText: string | null): DiffText[] {
  const oldData = parseJson(oldText);
  const newData = parseJson(newText);
  if (!oldData && newData) return [{ title: file, lines: [`New translation file with ${Object.keys(newData).length} strings.`] }];
  if (oldData && !newData) return [{ title: file, lines: ["Translation file removed."] }];
  if (!oldData || !newData) return [];
  const lines: string[] = [];
  const keys = [...new Set([...Object.keys(oldData), ...Object.keys(newData)])].sort();
  for (const key of keys) {
    const oldEntry = oldData[key] && typeof oldData[key] === "object" ? oldData[key] as JsonObject : null;
    const newEntry = newData[key] && typeof newData[key] === "object" ? newData[key] as JsonObject : null;
    if (!oldEntry) { lines.push(`Added string ${key}: ${formatValue(newEntry?.text)} (status: ${formatValue(newEntry?.status)}).`); continue; }
    if (!newEntry) { lines.push(`Removed string ${key}: ${formatValue(oldEntry.text)} (status: ${formatValue(oldEntry.status)}).`); continue; }
    if (oldEntry.text !== newEntry.text) lines.push(`Changed string ${key}: ${formatValue(oldEntry.text)} -> ${formatValue(newEntry.text)}.`);
    if (oldEntry.status !== newEntry.status) lines.push(`Status ${key}: ${formatValue(oldEntry.status)} -> ${formatValue(newEntry.status)}.`);
  }
  return [{ title: file, lines: lines.length ? lines : ["No translation changes."] }];
}

export function readableDiff(itemId: string, root = process.cwd()): DiffText[] {
  const change = getChange(root, itemId);
  return renderDiff(change.id, change.before, change.after);
}

export function renderPullRequestBody(itemId: string, before: Record<string, string | null>, after: Record<string, string | null>): string {
  const sections = renderDiff(itemId, before, after);
  const lines = ["## Content changes", ""];
  for (const section of sections) {
    lines.push(`### ${section.title}`);
    for (const line of section.lines) lines.push(`- ${line}`);
    lines.push("");
  }
  lines.push("<details>");
  lines.push("<summary>Technical details (raw JSON)</summary>");
  lines.push("");
  lines.push("```json");
  lines.push(JSON.stringify({ before, after }, null, 2));
  lines.push("```");
  lines.push("");
  lines.push("</details>");
  return lines.join("\n");
}
