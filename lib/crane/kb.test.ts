import { describe, expect, it } from "vitest";
import { languages } from "@/lib/languages";
import { getKnowledgeBase } from "./kb";

describe("generated real-data knowledge bases", () => {
  it("has no chunks and lists every guide section as unverified", () => {
    for (const language of languages) {
      const base = getKnowledgeBase(language);
      expect(base.chunks).toEqual([]);
      expect(Object.keys(base.coverage).sort()).toEqual([
        "apply-national-id",
        "apply-passport",
        "prepare-office-visit",
        "read-in-your-language",
        "register-business-name",
      ]);
      for (const guide of Object.values(base.coverage)) {
        expect(Object.values(guide.sections)).toEqual(
          Array.from({ length: 5 }, () => ({ status: "unverified" })),
        );
      }
    }
  });
});
