import assert from "node:assert/strict";
import test from "node:test";
import {
  buildChatTranslationPrompt,
  getUnmatchedGlossaryTerms,
  loadTranslationGlossary,
  type TranslationGlossary,
} from "@/lib/sunbird/prompts";

test("uses the documented single-line prompt for the baseline", () => {
  assert.equal(
    buildChatTranslationPrompt({
      english: "Make one trip, not two.",
      language: "lug",
      variant: "documented",
    }),
    "translate from english to luganda: Make one trip, not two.",
  );
});

test("adds only filled glossary terms to the glossary prompt", () => {
  const glossary: TranslationGlossary = {
    guide: { lug: "ekitabo ekikulungamya", nyn: "", ach: "" },
    office: { lug: "", nyn: "", ach: "" },
  };
  const prompt = buildChatTranslationPrompt({
    english: "Read the guide before you go.",
    language: "lug",
    variant: "glossary",
    glossary,
  });
  assert.match(prompt, /guide = ekitabo ekikulungamya/);
  assert.doesNotMatch(prompt, /office =/);
  assert.match(prompt, /Text: Read the guide before you go\./);
});

test("includes documented Luganda examples in the examples prompt", () => {
  const prompt = buildChatTranslationPrompt({
    english: "What to bring",
    language: "lug",
    variant: "examples",
  });
  assert.match(prompt, /English: Hello, how are you\?\nLuganda: Oli otya\?/);
  assert.match(prompt, /translate from english to luganda:/);
  assert.match(prompt, /Text: What to bring\n\nLuganda:$/);
});

test("rejects examples for languages without documented sample pairs", () => {
  assert.throws(
    () =>
      buildChatTranslationPrompt({
        english: "What to bring",
        language: "nyn",
        variant: "examples",
      }),
    /documented examples for Luganda only/,
  );
});

test("loads the editable glossary shape", () => {
  const glossary = loadTranslationGlossary();
  assert.deepEqual(glossary.guide, { lug: "", nyn: "", ach: "" });
});

test("reports missing filled glossary terms without treating them as errors", () => {
  const glossary: TranslationGlossary = {
    office: { lug: "ofiisi", nyn: "", ach: "" },
  };
  assert.deepEqual(
    getUnmatchedGlossaryTerms(
      "Confirm at the office.",
      "Kakasa mu kifo kino.",
      "lug",
      glossary,
    ),
    [{ source: "office", target: "ofiisi" }],
  );
  assert.deepEqual(
    getUnmatchedGlossaryTerms(
      "Confirm at the office.",
      "Kakasa mu ofiisi.",
      "lug",
      glossary,
    ),
    [],
  );
});
