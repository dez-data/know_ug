import { readFileSync } from "node:fs";
import { join } from "node:path";

export type GlossaryLanguage = "lug" | "nyn" | "ach";
export type Glossary = Record<string, Record<GlossaryLanguage, string>>;

export function loadGlossary(root = process.cwd(), contents?: string): Glossary {
  const raw = contents ?? readFileSync(join(root, "content", "translations", "glossary.json"), "utf8");
  const value = JSON.parse(raw) as unknown;
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Glossary must be a JSON object.");
  }
  for (const [term, targets] of Object.entries(value)) {
    if (!term || !targets || typeof targets !== "object" || Array.isArray(targets)) {
      throw new Error(`Invalid glossary term "${term}".`);
    }
    for (const language of ["lug", "nyn", "ach"] as const) {
      if (typeof (targets as Record<string, unknown>)[language] !== "string") {
        throw new Error(`Glossary term "${term}" must have a string ${language} target.`);
      }
    }
  }
  return value as Glossary;
}

export function glossaryWarnings(
  english: string,
  translation: string,
  glossary: Glossary,
  language: GlossaryLanguage,
): string[] {
  return Object.entries(glossary)
    .filter(([term, targets]) => targets[language] && english.toLocaleLowerCase().includes(term.toLocaleLowerCase()))
    .filter(([, targets]) => !translation.includes(targets[language]))
    .map(([term, targets]) => `WARNING: preferred term "${targets[language]}" for "${term}" is not used.`);
}
