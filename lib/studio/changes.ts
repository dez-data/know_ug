import "server-only";

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, unlinkSync } from "node:fs";
import { join } from "node:path";

export type ChangeKind = "New" | "Edited" | "Deleted";
export type ChangeGroup = "guide" | "interface" | "settings";
export type ChangeItem = { id: string; label: string; kind: ChangeKind; group: ChangeGroup; files: string[] };

function git(root: string, args: string[]): string {
  return execFileSync("git", args, { cwd: root, encoding: "utf8" });
}

function trackedAtOrigin(root: string, path: string): boolean {
  try {
    git(root, ["cat-file", "-e", `origin/main:${path}`]);
    return true;
  } catch {
    return false;
  }
}

function contentFiles(root: string): string[] {
  const out = git(root, ["ls-files", "--cached", "--others", "--exclude-standard", "--", "content"]);
  return out.split(/\r?\n/).filter(Boolean).map((p) => p.replace(/\\/g, "/"));
}

function changedFromOrigin(root: string): string[] {
  const names = git(root, ["diff", "--name-only", "--diff-filter=ACDMRTUXB", "origin/main", "--", "content"]).trim();
  const deleted = git(root, ["ls-tree", "-r", "--name-only", "origin/main", "--", "content"]).split(/\r?\n/).filter(Boolean)
    .filter((path) => !existsSync(join(root, path)));
  return [...new Set([...names.split(/\r?\n/).filter(Boolean), ...deleted, ...git(root, ["ls-files", "--others", "--exclude-standard", "--", "content"]).split(/\r?\n/).filter(Boolean)])]
    .map((path) => path.replace(/\\/g, "/"));
}

export function listChanges(root: string = process.cwd()): ChangeItem[] {
  try { git(root, ["fetch", "origin"]); } catch {}
  try { git(root, ["rev-parse", "--verify", "origin/main"]); } catch { return []; }
  const changed = changedFromOrigin(root);
  if (!changed.length) return [];
  const guideSlugs = new Set<string>();
  for (const path of changed) {
    let match = /^content\/guides\/([^/]+)\.json$/.exec(path);
    if (match) guideSlugs.add(match[1]);
    match = /^content\/translations\/[^/]+\/guides\/([^/]+)\.json$/.exec(path);
    if (match) guideSlugs.add(match[1]);
  }
  const items: ChangeItem[] = [];
  for (const slug of [...guideSlugs].sort()) {
    const guideFile = `content/guides/${slug}.json`;
    const files = changed.filter((path) => path === guideFile || /^content\/translations\/[^/]+\/guides\/[^/]+\.json$/.test(path) && path.endsWith(`/${slug}.json`));
    if (!files.length) continue;
    const workingGuide = join(root, guideFile);
    let kind: ChangeKind = "Edited";
    if (!trackedAtOrigin(root, guideFile) && existsSync(workingGuide)) kind = "New";
    else if (!existsSync(workingGuide) && trackedAtOrigin(root, guideFile)) kind = "Deleted";
    else if (!trackedAtOrigin(root, guideFile)) kind = "New";
    let label = slug;
    if (existsSync(workingGuide)) {
      try { label = (JSON.parse(readFileSync(workingGuide, "utf8")) as { title?: string }).title || slug; } catch {}
    }
    items.push({ id: `guide:${slug}`, label, kind, group: "guide", files });
  }

  const interfaceFiles = changed.filter((path) =>
    path.startsWith("content/ui/") ||
    /^content\/translations\/[^/]+\/ui\.json$/.test(path) ||
    path === "content/config/ui-key-labels.json");
  if (interfaceFiles.length) {
    items.push({ id: "interface", label: "Interface text", kind: interfaceKind(root, interfaceFiles), group: "interface", files: interfaceFiles });
  }

  const settingsFiles = changed.filter((path) =>
    (path.startsWith("content/config/") && path !== "content/config/ui-key-labels.json") ||
    path === "content/VERIFIERS.json" ||
    path === "content/REVIEWERS.json");
  if (settingsFiles.length) {
    items.push({ id: "settings", label: "Project settings", kind: groupKind(root, settingsFiles), group: "settings", files: settingsFiles });
  }
  return items;
}

function interfaceKind(root: string, files: string[]): ChangeKind {
  return groupKind(root, files);
}

function groupKind(root: string, files: string[]): ChangeKind {
  if (files.every((file) => !trackedAtOrigin(root, file) && existsSync(join(root, file)))) return "New";
  if (files.every((file) => trackedAtOrigin(root, file) && !existsSync(join(root, file)))) return "Deleted";
  return "Edited";
}

export function getChange(root: string, itemId: string): ChangeItem & { before: Record<string, string | null>; after: Record<string, string | null> };
export function getChange(itemId: string): ChangeItem & { before: Record<string, string | null>; after: Record<string, string | null> };
export function getChange(rootOrItemId: string, maybeItemId?: string): ChangeItem & { before: Record<string, string | null>; after: Record<string, string | null> } {
  const root = maybeItemId ? rootOrItemId : process.cwd();
  const itemId = maybeItemId ?? rootOrItemId;
  const item = listChanges(root).find((change) => change.id === itemId);
  if (!item) throw new Error("Change item not found.");
  const before: Record<string, string | null> = {};
  const after: Record<string, string | null> = {};
  for (const file of item.files) {
    try { before[file] = git(root, ["show", `origin/main:${file}`]); } catch { before[file] = null; }
    after[file] = existsSync(join(root, file)) ? readFileSync(join(root, file), "utf8") : null;
  }
  return { ...item, before, after };
}

export function discardChange(root: string, itemId: string): void;
export function discardChange(itemId: string): void;
export function discardChange(rootOrItemId: string, maybeItemId?: string): void {
  const root = maybeItemId ? rootOrItemId : process.cwd();
  const itemId = maybeItemId ?? rootOrItemId;
  const item = listChanges(root).find((change) => change.id === itemId);
  if (!item) throw new Error("Change item not found.");
  for (const file of item.files) {
    if (trackedAtOrigin(root, file)) git(root, ["checkout", "origin/main", "--", file]);
    else {
      const target = join(root, file);
      if (existsSync(target)) unlinkSync(target);
    }
  }
}

export function allContentFiles(root: string): string[] {
  return contentFiles(root);
}
