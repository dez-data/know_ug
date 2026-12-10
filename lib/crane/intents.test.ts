import { describe, expect, it } from "vitest";
import { getAllGuides } from "@/lib/guides";
import { matchCraneIntent } from "@/lib/crane/intents";

const guides = getAllGuides();

describe("matchCraneIntent", () => {
  const questions: [string, string, string][] = [
    ["What should I bring for my National ID?", "apply-national-id", "bring"],
    ["NIRA fees for an ID card", "apply-national-id", "fees"],
    ["Where is the identity card office?", "apply-national-id", "where"],
    ["How long does my NIN take?", "apply-national-id", "time"],
    ["Why was my National ID application rejected?", "apply-national-id", "rejection"],
    ["What documents for my passport?", "apply-passport", "bring"],
    ["How much is a passport?", "apply-passport", "fees"],
    ["Where is the passport office?", "apply-passport", "where"],
    ["How long does a travel document take?", "apply-passport", "time"],
    ["Why was my passport application denied?", "apply-passport", "rejection"],
    ["What papers for a business name?", "register-business-name", "bring"],
    ["What is the cost of a business name?", "register-business-name", "fees"],
    ["Where do I go to register a business?", "register-business-name", "where"],
    ["How many weeks for business registration?", "register-business-name", "time"],
    ["Why was my business name application refused?", "register-business-name", "rejection"],
    ["What do I need for an office visit?", "prepare-office-visit", "bring"],
    ["How much should I pay before I go?", "prepare-office-visit", "fees"],
    ["Office visit address?", "prepare-office-visit", "where"],
    ["How long is the office visit duration?", "prepare-office-visit", "time"],
    ["What mistakes get my office visit turned back?", "prepare-office-visit", "rejection"],
    ["What documents do I need for translation?", "read-in-your-language", "bring"],
    ["How much is language translation?", "read-in-your-language", "fees"],
    ["Where do I go for Luganda translation?", "read-in-your-language", "where"],
    ["How long does Runyankole translation take?", "read-in-your-language", "time"],
    ["Why was my Acholi translation request rejected?", "read-in-your-language", "rejection"],
    ["What should I carry for my passport?", "apply-passport", "bring"],
    ["Show me the requirements for a National ID", "apply-national-id", "bring"],
    ["What payment is needed to register a business name?", "register-business-name", "fees"],
    ["What office address handles a passport?", "apply-passport", "where"],
    ["What is the processing time for my NIRA application?", "apply-national-id", "time"],
  ];

  it.each(questions)("matches %s", (message, slug, section) => {
    expect(matchCraneIntent(message, guides)).toEqual({
      kind: "matched",
      slug,
      section,
    });
  });

  it("treats a tied guide match as unclear", () => {
    expect(matchCraneIntent("NIRA passport fees", guides)).toEqual({
      kind: "whichGuide",
      section: "fees",
    });
  });

  it("treats a tied section match as unclear when the guide is known", () => {
    expect(matchCraneIntent("passport fees office", guides)).toEqual({
      kind: "clarify",
      slug: "apply-passport",
    });
  });

  it("uses a valid guide context for section-only follow-ups", () => {
    expect(
      matchCraneIntent("And how much does it cost?", guides, "apply-passport"),
    ).toEqual({
      kind: "matched",
      slug: "apply-passport",
      section: "fees",
    });
  });

  it("asks which guide when a section-only question has no context", () => {
    expect(matchCraneIntent("How much does it cost?", guides)).toEqual({
      kind: "whichGuide",
      section: "fees",
    });
  });

  it("returns notcovered for unmatched domain questions", () => {
    expect(matchCraneIntent("What is on this government form?", guides)).toEqual({
      kind: "notcovered",
    });
  });

  it("returns offtopic for unrelated questions", () => {
    expect(matchCraneIntent("What is the weather tomorrow?", guides)).toEqual({
      kind: "offtopic",
    });
  });
});
