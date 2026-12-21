import { describe, expect, it } from "vitest";
import { sourceHash } from "./hash";
import { effectiveTranslationStatus, isReviewed } from "./status";
import type { TranslationEntry } from "./types";

describe("translation status",()=>{
 it("derives missing and stale",()=>{
  expect(effectiveTranslationStatus(undefined,"Hello")).toBe("missing");
  const entry: TranslationEntry={text:"Hello",sourceHash:"old",status:"reviewed",needsReview:false,translatedOn:"2026-01-01"};
  expect(effectiveTranslationStatus(entry,"Hello")).toBe("stale");
 });
 it("does not count edited as reviewed",()=>{
  const entry: TranslationEntry={text:"Hello",sourceHash:sourceHash("Hello"),status:"edited",needsReview:true,translatedOn:"2026-01-01"};
  expect(effectiveTranslationStatus(entry,"Hello")).toBe("edited");
  expect(isReviewed("edited")).toBe(false);
 });
});
