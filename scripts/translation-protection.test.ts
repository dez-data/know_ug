import assert from "node:assert/strict";
import test from "node:test";
import { isProtectedTranslationValid } from "@/lib/translation/protect";

test("rejects a translation that drops NIRA", () => {
  assert.equal(
    isProtectedTranslationValid("Apply through NIRA.", "Apply through the agency."),
    false,
  );
});

test("rejects a translation that changes a number", () => {
  assert.equal(
    isProtectedTranslationValid("This takes 4 min read.", "This takes 5 min read."),
    false,
  );
});

test("rejects a translation that drops a placeholder", () => {
  assert.equal(
    isProtectedTranslationValid("Return on {date}.", "Return later."),
    false,
  );
});
