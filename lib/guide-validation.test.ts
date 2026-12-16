import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { validateGuide } from "@/scripts/validate-guides";

const validGuide = JSON.parse(
  readFileSync("content/guides/apply-national-id.json", "utf8"),
) as Record<string, unknown>;

function cloneGuide(): Record<string, unknown> {
  return JSON.parse(JSON.stringify(validGuide)) as Record<string, unknown>;
}

function bringSection(guide: Record<string, unknown>): Record<string, unknown> {
  return (guide.sections as Record<string, Record<string, unknown>>).bring;
}

describe("guide validation", () => {
  it("allows an unlisted guide with all sections unverified", () => {
    const guide = cloneGuide();
    guide.listed = false;
    expect(validateGuide(guide, "apply-national-id.json", "2026-12-16")).toBe(
      "apply-national-id",
    );
  });

  it("rejects fields outside the guide data model", () => {
    const guide = cloneGuide();
    guide.unexpected = true;
    expect(() =>
      validateGuide(guide, "apply-national-id.json", "2026-12-16"),
    ).toThrow("unexpected field(s): unexpected");
  });

  it("requires unverified review dates to be null", () => {
    const guide = cloneGuide();
    bringSection(guide).reviewDueDate = "2027-01-01";
    expect(() =>
      validateGuide(guide, "apply-national-id.json", "2026-12-16"),
    ).toThrow("must be null while the section is unverified");
  });

  it("requires verified review dates after lastVerified", () => {
    const guide = cloneGuide();
    Object.assign(bringSection(guide), {
      status: "verified",
      items: ["Verified item"],
      sources: [
        {
          label: "Official source",
          url: "https://example.gov.ug",
          type: "official",
          accessed: "2026-12-16",
        },
      ],
      lastVerified: "2026-12-16",
      verifiedBy: "@verifier",
      reviewDueDate: "2026-12-16",
    });
    expect(() =>
      validateGuide(guide, "apply-national-id.json", "2026-12-16"),
    ).toThrow("must be after lastVerified");

    bringSection(guide).reviewDueDate = null;
    expect(() =>
      validateGuide(guide, "apply-national-id.json", "2026-12-16"),
    ).toThrow("verified sections need a valid ISO date");
  });
});
