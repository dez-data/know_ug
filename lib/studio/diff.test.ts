import { describe, expect, it } from "vitest";
import { renderDiff, renderPullRequestBody } from "./diff";

describe("Studio readable diffs", () => {
  it("renders guide metadata and section list changes without raw JSON", () => {
    const before = JSON.stringify({ title: "Old", sections: { bring: { status: "unverified", items: ["Passport"] } }, draft: { sections: { bring: { items: ["Passport"], sources: [], conflicts: [], notes: "" } } } });
    const after = JSON.stringify({ title: "New", sections: { bring: { status: "verified", items: ["Passport", "Photo"] } }, draft: { sections: { bring: { items: ["Passport", "Photo"], sources: [], conflicts: [], notes: "" } } } });
    const result = renderDiff("guide:example", { "content/guides/example.json": before }, { "content/guides/example.json": after });
    expect(result.some((section) => section.title === "Metadata" && section.lines.some((line) => line.includes("Old") && line.includes("New")))).toBe(true);
    expect(result.some((section) => section.title === "bring section" && section.lines.some((line) => line.includes("Live items")))).toBe(true);
    expect(renderPullRequestBody("guide:example",{ "content/guides/example.json":before},{ "content/guides/example.json":after })).toContain("## Content changes");
  });
});
