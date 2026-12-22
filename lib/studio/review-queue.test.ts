import { describe, expect, it } from "vitest";
import { buildReviewQueue } from "./review-queue";
import { sourceHash, type TranslationTarget } from "@/scripts/translation-data";

describe("R4 review queue", () => {
  it("builds guide, translation and change rows", () => {
    const target: TranslationTarget = {
      key: "ui:demo.notice",
      english: "Demo notice",
      file: "/repo/content/translations/lug/ui.json",
      kind: "ui",
      field: "demo.notice",
    };
    const rows = buildReviewQueue({
      handle: "reviewer",
      verifiers: ["reviewer"],
      reviewers: { lug: ["reviewer"] },
      guides: [{ slug: "test", title: "Test", draftSections: { bring: { items: ["Bring this"] } } }],
      targets: [target],
      entries: { lug: { [target.key]: { status: "edited", sourceHash: "old" } } },
      changes: [{ id: "guide:test", label: "Test", kind: "Edited", group: "guide", files: ["content/guides/test.json"] }],
    });
    expect(rows.map((row) => row.kind)).toEqual(["guide-draft", "translation", "change"]);
  });

  it("returns only role-appropriate rows and empty queue", () => {
    expect(buildReviewQueue({
      handle: "someone",
      verifiers: [],
      reviewers: { lug: ["reviewer"] },
      guides: [{ slug: "test", title: "Test", draftSections: { bring: { items: ["Bring this"] } } }],
      targets: [],
      entries: {},
      changes: [],
    })).toEqual([]);
  });

  it("marks English changed when the source hash differs", () => {
    const target: TranslationTarget = {
      key: "ui:demo.notice",
      english: "New English",
      file: "/repo/content/translations/lug/ui.json",
      kind: "ui",
      field: "demo.notice",
    };
    const [row] = buildReviewQueue({
      handle: "reviewer",
      verifiers: [],
      reviewers: { lug: ["reviewer"] },
      guides: [],
      targets: [target],
      entries: { lug: { [target.key]: { status: "machine", sourceHash: sourceHash("Old English") } } },
      changes: [],
    });
    expect(row).toMatchObject({ kind: "translation", englishChanged: true });
  });
});
