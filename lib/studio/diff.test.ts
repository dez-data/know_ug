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

  it("renders translation strings and status changes", () => {
    const before = JSON.stringify({ greeting: { text: "Hello", status: "machine" }, removed: { text: "Old", status: "reviewed" } });
    const after = JSON.stringify({ greeting: { text: "Hello edited", status: "reviewed" }, added: { text: "New", status: "fresh" } });
    const result = renderDiff("interface", {
      "content/translations/lug/ui.json": before,
    }, {
      "content/translations/lug/ui.json": after,
    });
    expect(result[0]?.lines.join("\n")).toContain("Changed string greeting");
    expect(result[0]?.lines.join("\n")).toContain("Status greeting");
    expect(result[0]?.lines.join("\n")).toContain("Added string added");
    expect(result[0]?.lines.join("\n")).toContain("Removed string removed");
  });
});
