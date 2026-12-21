import { describe, expect, it } from "vitest";
import {
  getNoticeDecision,
  isTranslatableString,
} from "@/lib/translation-notices";

describe("translation notice decisions", () => {
  it("shows AI for a fully machine page", () => {
    expect(
      getNoticeDecision([
        { key: "page.title", text: "Title", status: "machine" },
      ]),
    ).toBe("ai");
  });

  it("shows none for a fully reviewed page", () => {
    expect(
      getNoticeDecision([
        { key: "page.title", text: "Title", status: "reviewed" },
      ]),
    ).toBe("none");
  });

  it("prioritizes missing for a page with a missing string", () => {
    expect(
      getNoticeDecision([
        { key: "page.title", text: "Title", status: "machine" },
        { key: "page.missing", text: "Missing", status: "missing" },
      ]),
    ).toBe("missing");
  });

  it("does not count protected-only strings", () => {
    expect(isTranslatableString("agency", "NIRA")).toBe(false);
    expect(
      getNoticeDecision([
        { key: "agency", text: "NIRA", status: "missing" },
      ]),
    ).toBe("none");
  });

  it("shows missing for stale translations", () => {
    expect(
      getNoticeDecision([
        { key: "page.title", text: "Title", status: "stale" },
      ]),
    ).toBe("missing");
  });
});
