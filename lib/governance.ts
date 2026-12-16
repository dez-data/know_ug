import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export type VerifierConfig = { verifiers: string[] };
export type ReviewerConfig = Record<"lug" | "nyn" | "ach", string[]>;
export type OfficialDomainsConfig = {
  comment: string;
  domains: string[];
  reasons: Record<string, string>;
};
export type GovernanceConfig = {
  maintainers: string[];
  requireSecondVerifier: boolean;
  reviewIntervalDays: number;
};

const githubHandlePattern =
  /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;
const domainPattern =
  /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function fail(file: string, message: string): never {
  throw new Error(`${file}: ${message}`);
}

function readJson(file: string): unknown {
  const path = resolve(process.cwd(), file);
  try {
    return JSON.parse(readFileSync(path, "utf8")) as unknown;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`${file}: ${message}`);
  }
}

function parseHandles(
  value: unknown,
  file: string,
  field: string,
  allowEmpty: boolean,
): string[] {
  if (!Array.isArray(value) || (!allowEmpty && value.length === 0)) {
    fail(file, `${field} must be ${allowEmpty ? "an array" : "a non-empty array"}.`);
  }
  const handles = value.map((handle, index) => {
    if (typeof handle !== "string" || !githubHandlePattern.test(handle)) {
      fail(file, `${field}[${index}] must be a valid GitHub handle.`);
    }
    return handle;
  });
  if (new Set(handles).size !== handles.length) {
    fail(file, `${field} must not contain duplicate handles.`);
  }
  return handles;
}

export function parseVerifierConfig(value: unknown): VerifierConfig {
  const file = "content/VERIFIERS.json";
  if (!isRecord(value) || Object.keys(value).length !== 1) {
    fail(file, 'must contain only the "verifiers" field.');
  }
  return { verifiers: parseHandles(value.verifiers, file, "verifiers", false) };
}

export function parseReviewerConfig(value: unknown): ReviewerConfig {
  const file = "content/REVIEWERS.json";
  if (
    !isRecord(value) ||
    Object.keys(value).length !== 3 ||
    !["lug", "nyn", "ach"].every((language) =>
      Object.hasOwn(value, language),
    )
  ) {
    fail(file, 'must contain exactly the "lug", "nyn", and "ach" fields.');
  }
  return {
    lug: parseHandles(value.lug, file, "lug", true),
    nyn: parseHandles(value.nyn, file, "nyn", true),
    ach: parseHandles(value.ach, file, "ach", true),
  };
}

export function parseOfficialDomainsConfig(
  value: unknown,
): OfficialDomainsConfig {
  const file = "content/config/official-domains.json";
  if (
    !isRecord(value) ||
    Object.keys(value).length !== 3 ||
    typeof value.comment !== "string" ||
    value.comment.trim() === "" ||
    !Array.isArray(value.domains) ||
    !isRecord(value.reasons)
  ) {
    fail(file, 'must contain a comment, domains array, and reasons object.');
  }
  const domains = value.domains.map((domain, index) => {
    if (
      typeof domain !== "string" ||
      domain !== domain.toLowerCase() ||
      !domainPattern.test(domain)
    ) {
      fail(file, `domains[${index}] must be a lowercase hostname.`);
    }
    return domain;
  });
  if (domains.length === 0 || new Set(domains).size !== domains.length) {
    fail(file, "domains must be non-empty and contain no duplicates.");
  }
  const reasons = value.reasons;
  const reasonEntries = domains.map((domain) => {
    const reason = reasons[domain];
    if (typeof reason !== "string" || reason.trim() === "") {
      fail(file, "reasons must provide one non-empty reason per domain.");
    }
    return [domain, reason] as const;
  });
  if (Object.keys(reasons).length !== domains.length) {
    fail(file, "reasons must provide one non-empty reason per domain.");
  }
  return {
    comment: value.comment,
    domains,
    reasons: Object.fromEntries(reasonEntries),
  };
}

export function parseGovernanceConfig(value: unknown): GovernanceConfig {
  const file = "content/config/governance.json";
  const reviewIntervalDays = isRecord(value)
    ? value.reviewIntervalDays
    : undefined;
  if (
    !isRecord(value) ||
    Object.keys(value).length !== 3 ||
    typeof value.requireSecondVerifier !== "boolean" ||
    typeof reviewIntervalDays !== "number" ||
    !Number.isInteger(reviewIntervalDays) ||
    reviewIntervalDays < 1
  ) {
    fail(
      file,
      "must contain maintainers, requireSecondVerifier, and a positive reviewIntervalDays.",
    );
  }
  return {
    maintainers: parseHandles(
      value.maintainers,
      file,
      "maintainers",
      false,
    ),
    requireSecondVerifier: value.requireSecondVerifier,
    reviewIntervalDays,
  };
}

export function loadVerifierConfig(): VerifierConfig {
  return parseVerifierConfig(readJson("content/VERIFIERS.json"));
}

export function loadReviewerConfig(): ReviewerConfig {
  return parseReviewerConfig(readJson("content/REVIEWERS.json"));
}

export function loadOfficialDomainsConfig(): OfficialDomainsConfig {
  return parseOfficialDomainsConfig(
    readJson("content/config/official-domains.json"),
  );
}

export function loadGovernanceConfig(): GovernanceConfig {
  return parseGovernanceConfig(readJson("content/config/governance.json"));
}
