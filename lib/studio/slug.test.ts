import { describe, expect, it } from "vitest";
import { isValidGuideSlug, slugifyTitle } from "./slug";

describe("Studio guide slugs", () => {
  it("generates kebab-case slugs and validates them", () => {
    expect(slugifyTitle("  Apply for A Passport! ")).toBe("apply-for-a-passport");
    expect(isValidGuideSlug("apply-for-a-passport")).toBe(true);
    expect(isValidGuideSlug("Apply_for_a_passport")).toBe(false);
  });
});
