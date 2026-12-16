import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  loadGovernanceConfig,
  loadOfficialDomainsConfig,
  loadReviewerConfig,
  loadVerifierConfig,
} from "@/lib/governance";
import {
  checkPermissionChanges,
  secondVerifierReminder,
  type PermissionChange,
} from "@/scripts/verify-permissions";

type PermissionFixture = {
  cases: Array<{
    name: string;
    author: string;
    changes: PermissionChange[];
    expectedViolations: string[];
  }>;
};

const fixtures = JSON.parse(
  readFileSync("scripts/fixtures/verify-permissions.json", "utf8"),
) as PermissionFixture;

const baseConfigs = {
  verifiers: loadVerifierConfig(),
  reviewers: {
    ...loadReviewerConfig(),
    lug: ["lug-reviewer"],
  },
  officialDomains: loadOfficialDomainsConfig(),
  governance: loadGovernanceConfig(),
};

describe("verify-permissions fixture pairs", () => {
  it.each(fixtures.cases)("$name", ({ author, changes, expectedViolations }) => {
    const violations = checkPermissionChanges(author, baseConfigs, changes);
    expect(violations).toHaveLength(expectedViolations.length);
    for (const expected of expectedViolations) {
      expect(violations.join("\n")).toContain(expected);
    }
  });

  it("reminds maintainers when a second verifier is required", () => {
    expect(
      secondVerifierReminder({
        maintainers: ["dez-data"],
        requireSecondVerifier: true,
        reviewIntervalDays: 90,
      }),
    ).toContain("branch protection enforces this");
    expect(secondVerifierReminder(baseConfigs.governance)).toBeNull();
  });
});
