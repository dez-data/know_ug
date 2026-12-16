import { readdirSync, readFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadOfficialDomainsConfig } from "@/lib/governance";

const sectionKeys = ["bring", "fees", "where", "time", "rejection"] as const;
type SectionKey = (typeof sectionKeys)[number];
const githubHandlePattern =
  /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const timestamp = Date.parse(`${value}T00:00:00.000Z`);
  return (
    Number.isFinite(timestamp) &&
    new Date(timestamp).toISOString().slice(0, 10) === value
  );
}

function fail(file: string, field: string, message: string): never {
  throw new Error(`${file}: ${field}: ${message}`);
}

function validateAllowedKeys(
  value: Record<string, unknown>,
  file: string,
  field: string,
  allowedKeys: readonly string[],
): void {
  const unexpected = Object.keys(value).filter(
    (key) => !allowedKeys.includes(key),
  );
  if (unexpected.length > 0) {
    fail(file, field, `unexpected field(s): ${unexpected.join(", ")}.`);
  }
}

function validateSource(
  source: unknown,
  file: string,
  field: string,
  allowedDomains: readonly string[],
): asserts source is {
  label: string;
  url: string;
  type: "official" | "secondary";
  accessed: string;
} {
  if (!isRecord(source)) {
    fail(file, field, "must be an object.");
  }
  validateAllowedKeys(source, file, field, [
    "label",
    "url",
    "type",
    "accessed",
  ]);
  if (typeof source.label !== "string" || source.label.trim() === "") {
    fail(file, `${field}.label`, "must be a non-empty string.");
  }
  if (typeof source.url !== "string" || !source.url.startsWith("https://")) {
    fail(file, `${field}.url`, "must start with https://.");
  }
  try {
    const url = new URL(source.url);
    if (url.protocol !== "https:" || url.hostname === "") {
      fail(file, `${field}.url`, "must be a valid HTTPS URL.");
    }
  } catch {
    fail(file, `${field}.url`, "must be a valid HTTPS URL.");
  }
  if (source.type !== "official" && source.type !== "secondary") {
    fail(file, `${field}.type`, 'must be "official" or "secondary".');
  }
  if (source.type === "official") {
    const host = new URL(source.url).hostname.toLowerCase();
    if (
      !allowedDomains.some(
        (domain) => host === domain || host.endsWith(`.${domain}`),
      )
    ) {
      fail(
        file,
        `${field}.url`,
        `"${source.url}" uses an official host not on the allowlist.`,
      );
    }
  }
  if (!isIsoDate(source.accessed)) {
    fail(file, `${field}.accessed`, "must be a valid ISO date (YYYY-MM-DD).");
  }
}

function validateSources(
  value: unknown,
  file: string,
  field: string,
  allowedDomains: readonly string[],
): asserts value is Array<{
  label: string;
  url: string;
  type: "official" | "secondary";
  accessed: string;
}> {
  if (!Array.isArray(value)) {
    fail(file, field, "must be an array.");
  }
  value.forEach((source, index) =>
    validateSource(source, file, `${field}[${index}]`, allowedDomains),
  );
}

function validateKeys(
  value: unknown,
  file: string,
  field: string,
): asserts value is Record<SectionKey, unknown> {
  if (!isRecord(value)) {
    fail(file, field, "must be an object.");
  }

  const actualKeys = Object.keys(value);
  const missing = sectionKeys.filter((key) => !Object.hasOwn(value, key));
  const extra = actualKeys.filter(
    (key) => !sectionKeys.some((expected) => expected === key),
  );

  if (missing.length > 0) {
    fail(file, field, `missing section key(s): ${missing.join(", ")}.`);
  }
  if (extra.length > 0 || actualKeys.length !== sectionKeys.length) {
    fail(file, field, `must contain exactly: ${sectionKeys.join(", ")}.`);
  }
}

function validateSection(
  value: unknown,
  file: string,
  key: SectionKey,
  today: string,
  allowedDomains: readonly string[],
): void {
  const field = `sections.${key}`;
  if (!isRecord(value)) {
    fail(file, field, "must be an object.");
  }
  validateAllowedKeys(value, file, field, [
    "status",
    "items",
    "sources",
    "lastVerified",
    "verifiedBy",
    "reviewDueDate",
  ]);
  if (value.status !== "unverified" && value.status !== "verified") {
    fail(file, `${field}.status`, 'must be "unverified" or "verified".');
  }
  if (
    !Array.isArray(value.items) ||
    !value.items.every(
      (item) => typeof item === "string" && item.trim() !== "",
    )
  ) {
    fail(file, `${field}.items`, "must be an array of non-blank strings.");
  }
  validateSources(value.sources, file, `${field}.sources`, allowedDomains);
  if (value.lastVerified !== null && !isIsoDate(value.lastVerified)) {
    fail(file, `${field}.lastVerified`, "must be a valid ISO date or null.");
  }
  if (value.reviewDueDate !== null && !isIsoDate(value.reviewDueDate)) {
    fail(file, `${field}.reviewDueDate`, "must be a valid ISO date or null.");
  }
  if (value.verifiedBy !== null && typeof value.verifiedBy !== "string") {
    fail(file, `${field}.verifiedBy`, "must be a string or null.");
  }

  if (value.status === "unverified") {
    if (value.lastVerified !== null) {
      fail(file, `${field}.lastVerified`, "must be null while the section is unverified.");
    }
    if (value.verifiedBy !== null) {
      fail(file, `${field}.verifiedBy`, "must be null while the section is unverified.");
    }
    if (value.reviewDueDate !== null) {
      fail(file, `${field}.reviewDueDate`, "must be null while the section is unverified.");
    }
    if (value.items.length > 0) {
      fail(
        file,
        `${field}.items`,
        "must be empty while the section is unverified; keep unchecked items in draft.",
      );
    }
    return;
  }

  if (value.items.length === 0) {
    fail(file, `${field}.items`, "verified sections need at least one item.");
  }
  if (!value.sources.some((source) => source.type === "official")) {
    fail(
      file,
      `${field}.sources`,
      "verified sections need at least one official source.",
    );
  }
  if (!isIsoDate(value.lastVerified)) {
    fail(
      file,
      `${field}.lastVerified`,
      "verified sections need a valid ISO date.",
    );
  }
  if (!isIsoDate(value.reviewDueDate)) {
    fail(
      file,
      `${field}.reviewDueDate`,
      "verified sections need a valid ISO date.",
    );
  }
  if (value.reviewDueDate <= value.lastVerified) {
    fail(file, `${field}.reviewDueDate`, "must be after lastVerified.");
  }
  if (value.lastVerified > today) {
    fail(file, `${field}.lastVerified`, "cannot be in the future.");
  }
  if (
    typeof value.verifiedBy !== "string" ||
    !githubHandlePattern.test(value.verifiedBy)
  ) {
    fail(
      file,
      `${field}.verifiedBy`,
      "verified sections need a valid GitHub handle.",
    );
  }
}

function validateDraftSection(
  value: unknown,
  file: string,
  key: SectionKey,
  allowedDomains: readonly string[],
): void {
  const field = `draft.sections.${key}`;
  if (!isRecord(value)) {
    fail(file, field, "must be an object.");
  }
  validateAllowedKeys(value, file, field, [
    "items",
    "sources",
    "conflicts",
    "notes",
  ]);
  if (
    !Array.isArray(value.items) ||
    !value.items.every(
      (item) => typeof item === "string" && item.trim() !== "",
    )
  ) {
    fail(file, `${field}.items`, "must be an array of non-blank strings.");
  }
  validateSources(value.sources, file, `${field}.sources`, allowedDomains);
  if (
    !Array.isArray(value.conflicts) ||
    !value.conflicts.every((item) => typeof item === "string")
  ) {
    fail(file, `${field}.conflicts`, "must be an array of strings.");
  }
  if (typeof value.notes !== "string") {
    fail(file, `${field}.notes`, "must be a string.");
  }
}

export function validateGuide(
  value: unknown,
  file: string,
  today: string,
  allowedDomains: readonly string[] = loadOfficialDomainsConfig().domains,
): string {
  if (!isRecord(value)) {
    fail(file, "guide", "must be an object.");
  }
  validateAllowedKeys(value, file, "guide", [
    "slug",
    "listed",
    "updatedOn",
    "kind",
    "title",
    "agency",
    "category",
    "summary",
    "readMinutes",
    "sections",
    "draft",
    "_todo",
  ]);
  if (typeof value.slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.slug)) {
    fail(file, "slug", "must be kebab-case.");
  }
  if (typeof value.listed !== "boolean") {
    fail(file, "listed", "must be a boolean.");
  }
  if (!isIsoDate(value.updatedOn)) {
    fail(file, "updatedOn", "must be a valid ISO date (YYYY-MM-DD).");
  }

  const filename = basename(file, ".json");
  if (value.slug !== filename) {
    fail(file, "slug", `must match the filename "${filename}".`);
  }
  if (typeof value.kind !== "string" || !["process", "general"].includes(value.kind)) {
    fail(file, "kind", 'must be "process" or "general".');
  }
  for (const field of ["title", "agency", "category", "summary"] as const) {
    if (typeof value[field] !== "string" || value[field].trim() === "") {
      fail(file, field, "must be a non-empty string.");
    }
  }
  if (!Number.isInteger(value.readMinutes) || (value.readMinutes as number) <= 0) {
    fail(file, "readMinutes", "must be a positive integer.");
  }

  validateKeys(value.sections, file, "sections");
  for (const key of sectionKeys) {
    validateSection(value.sections[key], file, key, today, allowedDomains);
  }

  if (!isRecord(value.draft)) {
    fail(file, "draft", "must be an object.");
  }
  validateAllowedKeys(value.draft, file, "draft", ["collectedOn", "sections"]);
  if (value.draft.collectedOn !== null && !isIsoDate(value.draft.collectedOn)) {
    fail(file, "draft.collectedOn", "must be a valid ISO date or null.");
  }
  validateKeys(value.draft.sections, file, "draft.sections");
  for (const key of sectionKeys) {
    validateDraftSection(
      value.draft.sections[key],
      file,
      key,
      allowedDomains,
    );
  }

  if (value._todo !== undefined && typeof value._todo !== "string") {
    fail(file, "_todo", "must be a string when present.");
  }
  return value.slug;
}

function validateGuideFiles(): number {
  const directory = resolve(process.cwd(), "content", "guides");
  const files = readdirSync(directory)
    .filter((name) => name.endsWith(".json"))
    .sort();
  if (files.length === 0) {
    throw new Error("content/guides: no guide JSON files found.");
  }

  const seenSlugs = new Set<string>();
  const today = new Date().toISOString().slice(0, 10);
  const allowedDomains = loadOfficialDomainsConfig().domains;
  for (const name of files) {
    const path = join(directory, name);
    let data: unknown;
    try {
      data = JSON.parse(readFileSync(path, "utf8"));
    } catch (error) {
      const message = error instanceof Error ? error.message : "invalid JSON";
      throw new Error(`content/guides/${name}: JSON: ${message}`);
    }

    const slug = validateGuide(data, name, today, allowedDomains);
    if (seenSlugs.has(slug)) {
      fail(name, "slug", `duplicate slug "${slug}".`);
    }
    seenSlugs.add(slug);
  }

  return files.length;
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    const count = validateGuideFiles();
    console.log(`Validated ${count} guide files.`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
