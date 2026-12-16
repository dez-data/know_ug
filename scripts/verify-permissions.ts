import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  parseGovernanceConfig,
  parseOfficialDomainsConfig,
  parseReviewerConfig,
  parseVerifierConfig,
  type GovernanceConfig,
  type OfficialDomainsConfig,
  type ReviewerConfig,
  type VerifierConfig,
} from "@/lib/governance";

const configPaths = [
  "content/VERIFIERS.json",
  "content/REVIEWERS.json",
  "content/config/official-domains.json",
  "content/config/governance.json",
] as const;

export type PermissionConfigs = {
  verifiers: VerifierConfig;
  reviewers: ReviewerConfig;
  officialDomains: OfficialDomainsConfig;
  governance: GovernanceConfig;
};

export type PermissionChange = {
  path: string;
  base: unknown;
  candidate: unknown;
};

export function secondVerifierReminder(
  governance: GovernanceConfig,
): string | null {
  return governance.requireSecondVerifier
    ? "Reminder: a second verifier must approve this pull request; branch protection enforces this."
    : null;
}

function isPermissionChange(value: unknown): value is PermissionChange {
  return (
    isRecord(value) &&
    typeof value.path === "string" &&
    Object.hasOwn(value, "base") &&
    Object.hasOwn(value, "candidate")
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isEqual(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) {
    return true;
  }
  if (Array.isArray(left) && Array.isArray(right)) {
    return (
      left.length === right.length &&
      left.every((value, index) => isEqual(value, right[index]))
    );
  }
  if (isRecord(left) && isRecord(right)) {
    const leftKeys = Object.keys(left).sort();
    const rightKeys = Object.keys(right).sort();
    return (
      isEqual(leftKeys, rightKeys) &&
      leftKeys.every((key) => isEqual(left[key], right[key]))
    );
  }
  return false;
}

function hasValue(value: unknown): boolean {
  return value !== undefined && value !== null;
}

function sectionValue(
  guide: unknown,
  key: string,
  field: string,
  fallback: unknown,
): unknown {
  if (!isRecord(guide) || !isRecord(guide.sections)) {
    return fallback;
  }
  const section = guide.sections[key];
  if (!isRecord(section) || !Object.hasOwn(section, field)) {
    return fallback;
  }
  return section[field];
}

function guideHasLiveChange(base: unknown, candidate: unknown): boolean {
  const sections = ["bring", "fees", "where", "time", "rejection"];
  const liveFields = [
    { field: "items", fallback: [] },
    { field: "status", fallback: "unverified" },
    { field: "lastVerified", fallback: null },
    { field: "verifiedBy", fallback: null },
    { field: "reviewDueDate", fallback: null },
  ];

  if (
    !isEqual(
      isRecord(base) && base.listed === true,
      isRecord(candidate) && candidate.listed === true,
    )
  ) {
    return true;
  }

  return sections.some((section) =>
    liveFields.some(({ field, fallback }) => {
      const before = sectionValue(base, section, field, fallback);
      const after = sectionValue(candidate, section, field, fallback);
      if (isEqual(before, after)) {
        return false;
      }

      if (field === "status") {
        return before === "verified" || after === "verified";
      }
      if (field === "items") {
        return (
          (Array.isArray(before) && before.length > 0) ||
          (Array.isArray(after) && after.length > 0)
        );
      }
      return hasValue(before) || hasValue(after);
    }),
  );
}

function collectOfficialSources(value: unknown, path = ""): Array<{
  field: string;
  url: unknown;
}> {
  if (Array.isArray(value)) {
    return value.flatMap((item, index) =>
      collectOfficialSources(item, `${path}[${index}]`),
    );
  }
  if (!isRecord(value)) {
    return [];
  }
  const ownSource =
    value.type === "official"
      ? [{ field: `${path}.url`, url: value.url }]
      : [];
  return [
    ...ownSource,
    ...Object.entries(value).flatMap(([key, child]) =>
      collectOfficialSources(child, path ? `${path}.${key}` : key),
    ),
  ];
}

function officialUrlError(urlValue: unknown, domains: readonly string[]): string | null {
  if (typeof urlValue !== "string") {
    return `URL "${String(urlValue)}" must be an HTTPS URL on the official-domain allowlist.`;
  }
  let url: URL;
  try {
    url = new URL(urlValue);
  } catch {
    return `URL "${urlValue}" must be an HTTPS URL on the official-domain allowlist.`;
  }
  if (
    url.protocol !== "https:" ||
    !domains.some(
      (domain) =>
        url.hostname === domain || url.hostname.endsWith(`.${domain}`),
    )
  ) {
    return `URL "${urlValue}" must be HTTPS and use an allowed official domain.`;
  }
  return null;
}

function translationReviewPaths(
  base: unknown,
  candidate: unknown,
  path = "",
): string[] {
  if (!isRecord(candidate)) {
    return [];
  }
  if ("status" in candidate) {
    return candidate.status === "reviewed" && !isEqual(base, candidate)
      ? [path || "/"]
      : [];
  }

  const previous = isRecord(base) ? base : {};
  return Object.keys(candidate).flatMap((key) =>
    translationReviewPaths(
      previous[key],
      candidate[key],
      path ? `${path}.${key}` : key,
    ),
  );
}

export function checkPermissionChanges(
  author: string,
  configs: PermissionConfigs,
  changes: readonly PermissionChange[],
): string[] {
  const violations: string[] = [];
  const isVerifier = configs.verifiers.verifiers.includes(author);
  const isMaintainer = configs.governance.maintainers.includes(author);

  for (const change of changes) {
    if (configPaths.includes(change.path as (typeof configPaths)[number])) {
      if (!isMaintainer) {
        violations.push(
          `${change.path}: only a maintainer listed on the base branch may change trust configuration.`,
        );
      }
      continue;
    }

    if (change.path.startsWith("content/guides/") && change.path.endsWith(".json")) {
      for (const { field, url } of collectOfficialSources(change.candidate)) {
        const error = officialUrlError(url, configs.officialDomains.domains);
        if (error) {
          violations.push(`${change.path}: ${field}: ${error}`);
        }
      }
      if (guideHasLiveChange(change.base, change.candidate) && !isVerifier) {
        violations.push(
          `${change.path}: live guide fields changed; author "${author}" is not a verifier on the base branch.`,
        );
      }
      continue;
    }

    const match = /^content\/translations\/(lug|nyn|ach)\/.+\.json$/.exec(
      change.path,
    );
    if (match) {
      for (const field of translationReviewPaths(
        change.base,
        change.candidate,
      )) {
        if (!configs.reviewers[match[1] as keyof ReviewerConfig].includes(author)) {
          violations.push(
            `${change.path}: translation entry "${field}" is marked reviewed; author "${author}" is not a ${match[1]} reviewer on the base branch.`,
          );
        }
      }
    }
  }

  return violations;
}

function runGit(args: string[]): string {
  return execFileSync("git", args, {
    cwd: process.cwd(),
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

function showBaseFile(base: string, path: string): unknown {
  const content = runGit(["show", `${base}:${path}`]);
  return JSON.parse(content) as unknown;
}

function loadBaseConfigs(base: string): PermissionConfigs {
  return {
    verifiers: parseVerifierConfig(showBaseFile(base, configPaths[0])),
    reviewers: parseReviewerConfig(showBaseFile(base, configPaths[1])),
    officialDomains: parseOfficialDomainsConfig(
      showBaseFile(base, configPaths[2]),
    ),
    governance: parseGovernanceConfig(showBaseFile(base, configPaths[3])),
  };
}

function readWorkingFile(path: string): unknown {
  return JSON.parse(readFileSync(resolve(process.cwd(), path), "utf8")) as unknown;
}

function changesSince(base: string): PermissionChange[] {
  const changedPaths = runGit([
    "diff",
    "--no-renames",
    "--name-only",
    "-z",
    `${base}...HEAD`,
    "--",
    "content/guides",
    "content/translations",
    ...configPaths,
  ])
    .split("\0")
    .filter(Boolean);

  return changedPaths.map((path) => {
    const basePath = runGit([
      "ls-tree",
      "-r",
      "--name-only",
      base,
      "--",
      path,
    ]).trim();
    const before = basePath === path ? showBaseFile(base, path) : null;
    const after = existsSync(resolve(process.cwd(), path))
      ? readWorkingFile(path)
      : null;
    return { path, base: before, candidate: after };
  });
}

function parseArgs(args: string[]): { base: string; author: string } {
  let base: string | undefined;
  let author: string | undefined;
  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === "--base") {
      base = args[++index];
    } else if (args[index] === "--author") {
      author = args[++index];
    } else {
      throw new Error(`Unknown argument "${args[index]}".`);
    }
  }
  if (!base || !author) {
    throw new Error(
      "Usage: verify-permissions --base <git-ref> --author <github-handle>",
    );
  }
  const isHandle = /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/.test(
    author,
  );
  const isBotLogin =
    /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}\[bot\]$/.test(
      author,
    );
  if (!isHandle && !isBotLogin) {
    throw new Error(`Invalid GitHub author handle "${author}".`);
  }
  return { base, author };
}

function fixtureConfigs(value: unknown): PermissionConfigs {
  if (!isRecord(value)) {
    throw new Error("Permission fixture is missing baseConfigs.");
  }
  return {
    verifiers: parseVerifierConfig(value.verifiers),
    reviewers: parseReviewerConfig(value.reviewers),
    officialDomains: parseOfficialDomainsConfig(value.officialDomains),
    governance: parseGovernanceConfig(value.governance),
  };
}

function runFixture(name: string): void {
  const fixturePath = resolve(
    process.cwd(),
    "scripts",
    "fixtures",
    "verify-permissions.json",
  );
  const fixture = JSON.parse(readFileSync(fixturePath, "utf8")) as unknown;
  if (!isRecord(fixture) || !Array.isArray(fixture.cases)) {
    throw new Error(`${fixturePath}: invalid fixture file.`);
  }
  const selected = fixture.cases.find(
    (testCase) => isRecord(testCase) && testCase.name === name,
  );
  if (
    !isRecord(selected) ||
    typeof selected.author !== "string" ||
    !Array.isArray(selected.changes) ||
    !selected.changes.every(isPermissionChange)
  ) {
    throw new Error(`Unknown permission fixture "${name}".`);
  }
  const violations = checkPermissionChanges(
    selected.author,
    fixtureConfigs(fixture.baseConfigs),
    selected.changes,
  );
  if (violations.length > 0) {
    console.error(`Permission check failed (${violations.length} violation(s)):`);
    for (const violation of violations) {
      console.error(`- ${violation}`);
    }
    process.exitCode = 1;
    return;
  }
  console.log(
    `Permission check passed for ${selected.author} (fixture: ${name}).`,
  );
}

function main(): void {
  const args = process.argv.slice(2);
  if (args[0] === "--simulate" && args.length === 2) {
    runFixture(args[1]);
    return;
  }
  const { base, author } = parseArgs(args);
  const configs = loadBaseConfigs(base);
  const changes = changesSince(base);
  const violations = checkPermissionChanges(author, configs, changes);

  const reminder = secondVerifierReminder(configs.governance);
  if (reminder) {
    console.log(reminder);
  }
  if (violations.length > 0) {
    console.error(`Permission check failed (${violations.length} violation(s)):`);
    for (const violation of violations) {
      console.error(`- ${violation}`);
    }
    process.exitCode = 1;
    return;
  }
  console.log(`Permission check passed for ${author} (${changes.length} changed file(s)).`);
}

if (
  process.argv[1] &&
  resolve(process.argv[1]).toLowerCase() ===
    resolve(fileURLToPath(import.meta.url)).toLowerCase()
) {
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
