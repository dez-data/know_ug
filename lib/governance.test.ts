import { describe, expect, it } from "vitest";
import {
  loadGovernanceConfig,
  loadOfficialDomainsConfig,
  loadReviewerConfig,
  loadVerifierConfig,
  parseGovernanceConfig,
  parseOfficialDomainsConfig,
  parseReviewerConfig,
  parseVerifierConfig,
} from "@/lib/governance";

describe("governance trust configuration", () => {
  it("loads the current trust files with typed values", () => {
    expect(loadVerifierConfig().verifiers).toContain("dez-data");
    expect(loadReviewerConfig()).toEqual({ lug: ["dez-data"], nyn: [], ach: [] });
    expect(loadOfficialDomainsConfig().domains).toContain("nira.go.ug");
    expect(loadGovernanceConfig()).toEqual({
      maintainers: ["dez-data"],
      requireSecondVerifier: false,
      reviewIntervalDays: 90,
    });
  });

  it("rejects invalid handles and reviewer languages", () => {
    expect(() => parseVerifierConfig({ verifiers: ["@dez-data"] })).toThrow(
      "valid GitHub handle",
    );
    expect(() =>
      parseReviewerConfig({ lug: [], nyn: [], ach: [], en: [] }),
    ).toThrow("exactly the");
  });

  it("requires a reason for every allowed domain", () => {
    expect(() =>
      parseOfficialDomainsConfig({
        comment: "Record reasons.",
        domains: ["example.go.ug"],
        reasons: {},
      }),
    ).toThrow("one non-empty reason per domain");
  });

  it("requires valid governance settings", () => {
    expect(() =>
      parseGovernanceConfig({
        maintainers: ["dez-data"],
        requireSecondVerifier: false,
        reviewIntervalDays: 0,
      }),
    ).toThrow("positive reviewIntervalDays");
  });
});
