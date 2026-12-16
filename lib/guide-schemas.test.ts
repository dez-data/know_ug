import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  getGuideSchemaErrors,
  getImportSchemaErrors,
  validateGuideSchemaFiles,
} from "@/lib/guide-schemas";

const guideDirectory = resolve(process.cwd(), "content", "guides");
const importExample = JSON.parse(
  readFileSync(
    resolve(
      process.cwd(),
      "content",
      "import-example",
      "guides.example.json",
    ),
    "utf8",
  ),
) as unknown;

function readGuide(filename: string): Record<string, unknown> {
  return JSON.parse(
    readFileSync(join(guideDirectory, filename), "utf8"),
  ) as Record<string, unknown>;
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

describe("guide and import schemas", () => {
  it("accepts every real guide and the example import", () => {
    const guideFiles = readdirSync(guideDirectory)
      .filter((filename) => filename.endsWith(".json"))
      .sort();
    for (const filename of guideFiles) {
      expect(getGuideSchemaErrors(readGuide(filename)), filename).toEqual([]);
    }
    expect(getImportSchemaErrors(importExample)).toEqual([]);
    expect(validateGuideSchemaFiles()).toBe(guideFiles.length);
  });

  it("rejects malformed guide and import fixtures", () => {
    const validGuide = readGuide("apply-national-id.json");
    const badSlug = clone(validGuide);
    badSlug.slug = "Bad Slug";
    expect(getGuideSchemaErrors(badSlug).length).toBeGreaterThan(0);

    const missingSection = clone(validGuide);
    delete (missingSection.sections as Record<string, unknown>).time;
    expect(getGuideSchemaErrors(missingSection).length).toBeGreaterThan(0);

    const badDate = clone(validGuide);
    badDate.updatedOn = "2026-02-30";
    expect(getGuideSchemaErrors(badDate).length).toBeGreaterThan(0);

    const badReadMinutes = clone(importExample);
    const exampleGuide = (
      badReadMinutes as { guides: Array<Record<string, unknown>> }
    ).guides[0];
    exampleGuide.readMinutes = 0;
    expect(getImportSchemaErrors(badReadMinutes).length).toBeGreaterThan(0);

    const liveFieldImport = clone(importExample);
    const importedGuide = (
      liveFieldImport as { guides: Array<Record<string, unknown>> }
    ).guides[0];
    importedGuide.sections = {};
    expect(getImportSchemaErrors(liveFieldImport).length).toBeGreaterThan(0);

    const insecureImport = clone(importExample);
    const insecureGuide = (
      insecureImport as {
        guides: Array<{
          draft: {
            sections: {
              bring: { sources: Array<{ url: string }> };
            };
          };
        }>;
      }
    ).guides[0];
    insecureGuide.draft.sections.bring.sources[0].url =
      "http://example.com/widget-licence";
    expect(getImportSchemaErrors(insecureImport).length).toBeGreaterThan(0);
  });

  it("requires null verification metadata on unverified sections and non-blank items", () => {
    const guide = readGuide("apply-national-id.json");
    const section = (
      guide.sections as Record<string, Record<string, unknown>>
    ).bring;

    section.lastVerified = "2026-12-16";
    expect(getGuideSchemaErrors(guide).length).toBeGreaterThan(0);

    section.lastVerified = null;
    section.verifiedBy = null;
    section.items = ["  "];
    expect(getGuideSchemaErrors(guide).length).toBeGreaterThan(0);

    section.items = [];
    const draftSection = (
      guide.draft as {
        sections: Record<string, Record<string, unknown>>;
      }
    ).sections.bring;
    draftSection.items = [""];
    expect(getGuideSchemaErrors(guide).length).toBeGreaterThan(0);
  });
});
