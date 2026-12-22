import type { ChangeItem } from "./changes";
import { sourceHash, type TranslationTarget } from "@/scripts/translation-data";

export type GuideDraftQueueRow = {
  kind: "guide-draft";
  slug: string;
  title: string;
  section: string;
  uncheckedCount: number;
};

export type TranslationQueueRow = {
  kind: "translation";
  scope: "interface" | "guide";
  slug?: string;
  language: string;
  count: number;
  englishChanged: boolean;
  beforeAfter: Array<{ key: string; before: string; after: string }>;
};

export type ChangeQueueRow = Omit<ChangeItem, "kind"> & { kind: "change"; changeKind: ChangeItem["kind"] };

export type ReviewQueueRow = GuideDraftQueueRow | TranslationQueueRow | ChangeQueueRow;

export function buildReviewQueue(input: {
  handle: string;
  verifiers: readonly string[];
  reviewers: Record<string, readonly string[]>;
  guides: Array<{
    slug: string;
    title: string;
    draftSections: Record<string, { items: string[] }>;
  }>;
  targets: TranslationTarget[];
  entries: Record<string, Record<string, { text?: string; status?: string; sourceHash?: string }>>;
  changes: ChangeItem[];
}): ReviewQueueRow[] {
  const rows: ReviewQueueRow[] = [];
  if (input.verifiers.includes(input.handle)) {
    for (const guide of input.guides) {
      for (const [section, draft] of Object.entries(guide.draftSections)) {
        if (draft.items.length) {
          rows.push({
            kind: "guide-draft",
            slug: guide.slug,
            title: guide.title,
            section,
            uncheckedCount: draft.items.length,
          });
        }
      }
    }
  }

  for (const [language, handles] of Object.entries(input.reviewers)) {
    if (!handles.includes(input.handle)) continue;
    const eligible = input.targets.filter((target) => {
      const fileLanguage = target.file.replace(/\\/g, "/").includes(`/translations/${language}/`);
      if (!fileLanguage) return false;
      const file = target.kind === "ui"
        ? "interface"
        : target.kind === "guide" || target.kind === "guide-item"
          ? "guide"
          : "";
      if (!file) return false;
      const source = input.entries[language]?.[target.key];
      return source?.status === "machine" || source?.status === "edited";
    });
    const groups = new Map<string, TranslationTarget[]>();
    for (const target of eligible) {
      const key = target.kind === "ui" ? "interface" : `guide:${target.slug}`;
      groups.set(key, [...(groups.get(key) ?? []), target]);
    }
    for (const [scope, targets] of groups) {
      const changed = targets.filter((target) => {
        const entry = input.entries[language]?.[target.key];
        return Boolean(entry?.sourceHash && entry.sourceHash !== sourceHash(target.english));
      });
      rows.push({
        kind: "translation",
        scope: scope === "interface" ? "interface" : "guide",
        slug: scope.startsWith("guide:") ? scope.slice(6) : undefined,
        language,
        count: targets.length,
        englishChanged: changed.length > 0,
        beforeAfter: changed.map((target) => ({ key: target.key, before: "English changed since this translation", after: target.english })),
      });
    }
  }

  for (const change of input.changes) rows.push({
    kind: "change",
    id: change.id,
    label: change.label,
    changeKind: change.kind,
    group: change.group,
    files: change.files,
  });
  return rows;
}
