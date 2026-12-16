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
          url: "https://nira.go.ug",
          type: "official",
          accessed: "2026-12-16",
        },
      ],
      lastVerified: "2026-12-16",
      verifiedBy: "verifier",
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

  it("requires unverified verification metadata to be null", () => {
    const guide = cloneGuide();
    bringSection(guide).lastVerified = "2026-12-01";
    expect(() =>
      validateGuide(guide, "apply-national-id.json", "2026-12-16"),
    ).toThrow("lastVerified: must be null");

    bringSection(guide).lastVerified = null;
    bringSection(guide).verifiedBy = "dez-data";
    expect(() =>
      validateGuide(guide, "apply-national-id.json", "2026-12-16"),
    ).toThrow("verifiedBy: must be null");
  });

  it("requires a GitHub-style handle on verified sections", () => {
    const guide = cloneGuide();
    Object.assign(bringSection(guide), {
      status: "verified",
      items: ["Verified item"],
      sources: [
        {
          label: "Official source",
          url: "https://nira.go.ug",
          type: "official",
          accessed: "2026-12-16",
        },
      ],
      lastVerified: "2026-12-16",
      verifiedBy: "@dez-data",
      reviewDueDate: "2027-03-16",
    });
    expect(() =>
      validateGuide(guide, "apply-national-id.json", "2026-12-16"),
    ).toThrow("valid GitHub handle");
  });

  it("does not require a verified handle to remain in the current verifier list", () => {
    const guide = cloneGuide();
    Object.assign(bringSection(guide), {
      status: "verified",
      items: ["Verified item"],
      sources: [
        {
          label: "Official source",
          url: "https://nira.go.ug",
          type: "official",
          accessed: "2026-12-16",
        },
      ],
      lastVerified: "2026-12-16",
      verifiedBy: "removed-verifier",
      reviewDueDate: "2027-03-16",
    });

    expect(validateGuide(guide, "apply-national-id.json", "2026-12-16")).toBe(
      "apply-national-id",
    );
  });

  it("rejects blank live and draft items", () => {
    const guide = cloneGuide();
    (
      (guide.sections as Record<string, Record<string, unknown>>)
        .bring.items as string[]
    ).push("  ");
    expect(() =>
      validateGuide(guide, "apply-national-id.json", "2026-12-16"),
    ).toThrow("must be an array of non-blank strings");

    const draftBring = (
      guide.draft as {
        sections: Record<string, { items: string[] }>;
      }
    ).sections.bring;
    draftBring.items.push("");
    expect(() =>
      validateGuide(guide, "apply-national-id.json", "2026-12-16"),
    ).toThrow("must be an array of non-blank strings");
  });

  it("rejects official sources outside the allowlist and names the guide, section, and URL", () => {
    const guide = cloneGuide();
    const draftBring = (
      guide.draft as {
        sections: Record<string, { sources: Array<Record<string, unknown>> }>;
      }
    ).sections.bring;
    draftBring.sources.push({
      label: "Unknown official site",
      url: "https://unknown.example.org/path",
      type: "official",
      accessed: "2026-12-16",
    });

    expect(() =>
      validateGuide(guide, "apply-national-id.json", "2026-12-16"),
    ).toThrow(
      'apply-national-id.json: draft.sections.bring.sources[0].url: "https://unknown.example.org/path"',
    );
  });

  it("accepts official subdomains only at a hostname boundary", () => {
    const guide = cloneGuide();
    const draftBring = (
      guide.draft as {
        sections: Record<string, { sources: Array<Record<string, unknown>> }>;
      }
    ).sections.bring;
    draftBring.sources.push({
      label: "Official subdomain",
      url: "https://portal.nira.go.ug/service",
      type: "official",
      accessed: "2026-12-16",
    });
    expect(validateGuide(guide, "apply-national-id.json", "2026-12-16")).toBe(
      "apply-national-id",
    );
  });
});
