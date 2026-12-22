import { describe, expect, it } from "vitest";
import { importedCsvStatus, parseTranslationCsv, writeTranslationCsv } from "@/lib/studio/csv";

describe("Studio translation CSV", () => {
  it("round trips rows", () => {
    const rows=[{key:"ui:a",english:"Hello",translation:"Mirembe",status:"edited",notes:""}];
    expect(parseTranslationCsv(writeTranslationCsv(rows))).toEqual(rows);
  });
  it("rejects broken rows", () => {
    expect(() => parseTranslationCsv("key,english,translation,status,notes\nui:a,Hello,,edited,")).toThrow("translation is empty");
  });
  it("uses reviewer status only for listed reviewers", () => {
    expect(importedCsvStatus(true)).toBe("reviewed");
    expect(importedCsvStatus(false)).toBe("edited");
  });
});
