import "server-only";

import { readFileSync } from "node:fs";
import { join } from "node:path";

function readJson(relativePath: string): unknown {
  return JSON.parse(
    readFileSync(join(process.cwd(), relativePath), "utf8"),
  ) as unknown;
}

export type SiteConfig = { ticketGuide: string };

export function getSiteConfig(): SiteConfig {
  const value = readJson("content/config/site.json");
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value) ||
    typeof (value as { ticketGuide?: unknown }).ticketGuide !== "string"
  ) {
    throw new Error("content/config/site.json: expected { ticketGuide: string }.");
  }
  return value as SiteConfig;
}

export function getUntranslatedAllowed(): string[] {
  const value = readJson("content/config/untranslated-allowed.json");
  if (
    !Array.isArray(value) ||
    !value.every((key) => typeof key === "string")
  ) {
    throw new Error(
      "content/config/untranslated-allowed.json: expected a string array.",
    );
  }
  return value;
}
