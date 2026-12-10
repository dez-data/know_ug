import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Language } from "@/lib/languages";

export type PromptVariant = "documented" | "glossary" | "examples";
export type TranslationGlossary = Record<
  string,
  Record<Exclude<Language, "en">, string>
>;

const targetNames: Record<Exclude<Language, "en">, string> = {
  lug: "luganda",
  nyn: "runyankole",
  ach: "acholi",
};

const lugandaExamples = [
  {
    english: "Hello, how are you?",
    translation: "Oli otya?",
  },
  {
    english: "i am very hungry they should serve food in time",
    translation: "Ndi muyala nnyo, emmere erina okugabibwa mu budde.",
  },
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function loadTranslationGlossary(): TranslationGlossary {
  const path = join(
    process.cwd(),
    "content",
    "translations",
    "glossary.json",
  );
  const value = JSON.parse(readFileSync(path, "utf8")) as unknown;
  if (!isRecord(value)) {
    throw new Error(`${path}: glossary must be an object.`);
  }

  const glossary: TranslationGlossary = {};
  for (const [term, targets] of Object.entries(value)) {
    if (!term.trim() || !isRecord(targets)) {
      throw new Error(`${path}: invalid glossary entry "${term}".`);
    }
    const unknownLanguages = Object.keys(targets).filter(
      (key) => key !== "lug" && key !== "nyn" && key !== "ach",
    );
    if (unknownLanguages.length > 0) {
      throw new Error(
        `${path}: "${term}" has unknown language "${unknownLanguages[0]}".`,
      );
    }
    const lug = targets.lug;
    const nyn = targets.nyn;
    const ach = targets.ach;
    if (
      typeof lug !== "string" ||
      typeof nyn !== "string" ||
      typeof ach !== "string"
    ) {
      throw new Error(
        `${path}: "${term}" needs string values for lug, nyn, and ach.`,
      );
    }
    glossary[term] = { lug, nyn, ach };
  }
  return glossary;
}

export function getUnmatchedGlossaryTerms(
  english: string,
  translation: string,
  language: Exclude<Language, "en">,
  glossary: TranslationGlossary,
): Array<{ source: string; target: string }> {
  const sourceText = english.toLocaleLowerCase();
  const translatedText = translation.toLocaleLowerCase();
  return Object.entries(glossary).flatMap(([source, targets]) => {
    const target = targets[language].trim();
    return target !== "" &&
      sourceText.includes(source.toLocaleLowerCase()) &&
      !translatedText.includes(target.toLocaleLowerCase())
      ? [{ source, target }]
      : [];
  });
}

export function buildChatTranslationPrompt(options: {
  english: string;
  language: Exclude<Language, "en">;
  variant: PromptVariant;
  glossary?: TranslationGlossary;
}): string {
  const { english, language, variant } = options;
  const targetName = targetNames[language];
  if (variant === "documented") {
    return `translate from english to ${targetName}: ${english}`;
  }

  if (variant === "glossary") {
    const terms = Object.entries(options.glossary ?? {})
      .filter(([, values]) => values[language].trim() !== "")
      .map(([source, values]) => `${source} = ${values[language]}`);
    const glossary = terms.length > 0
      ? terms.join("\n")
      : "(No target-language glossary terms have been filled in yet.)";
    return [
      `translate from english to ${targetName}.`,
      "Use these preferred translations consistently when the terms occur:",
      glossary,
      `Text: ${english}`,
    ].join("\n");
  }

  if (language !== "lug") {
    throw new Error(
      'The "examples" prompt variant currently has documented examples for Luganda only.',
    );
  }
  const examples = lugandaExamples
    .map(
      (example) =>
        `English: ${example.english}\nLuganda: ${example.translation}`,
    )
    .join("\n\n");
  return [
    "translate from english to luganda:",
    "Use these examples as translation guidance:",
    examples,
    `Text: ${english}`,
    "Luganda:",
  ].join("\n\n");
}
