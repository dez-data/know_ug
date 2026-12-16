import { describe, expect, it } from "vitest";
import {
  languageReadiness,
  loadLanguageReadinessConfig,
} from "@/lib/language-readiness";
import { isTranslationReady, languages } from "@/lib/languages";

describe("language readiness configuration", () => {
  it("preserves the configured readiness for each public language", () => {
    expect(languageReadiness).toEqual({
      lug: { translationReady: false },
      nyn: { translationReady: false },
      ach: { translationReady: false },
    });
    expect(languages.map(isTranslationReady)).toEqual([
      false,
      false,
      false,
      false,
    ]);
  });

  it("rejects missing languages and non-boolean readiness values", () => {
    expect(() =>
      loadLanguageReadinessConfig({
        lug: { translationReady: false },
        nyn: { translationReady: false },
      }),
    ).toThrow("expected exactly lug, nyn, ach");
    expect(() =>
      loadLanguageReadinessConfig({
        lug: { translationReady: "false" },
        nyn: { translationReady: false },
        ach: { translationReady: false },
      }),
    ).toThrow("lug.translationReady must be a boolean");
  });
});
