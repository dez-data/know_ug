import { describe, expect, it } from "vitest";
import {
  GITHUB_REPOSITORY_URL,
  getGuideCorrectionUrl,
} from "@/lib/github";

describe("guide correction issue links", () => {
  it("uses the repository template and pre-fills the guide slug", () => {
    const url = new URL(getGuideCorrectionUrl("apply-passport"));

    expect(url.origin + url.pathname).toBe(
      `${GITHUB_REPOSITORY_URL}/issues/new`,
    );
    expect(url.searchParams.get("template")).toBe("guide-correction.yml");
    expect(url.searchParams.get("title")).toContain("apply-passport");
    expect(url.searchParams.get("body")).toContain(
      "Guide slug: apply-passport",
    );
  });
});
