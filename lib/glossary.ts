export type GlossaryTargets = { lug: string; nyn: string; ach: string };
export type Glossary = Record<string, GlossaryTargets>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function loadGlossary(value: unknown): Glossary {
  if (!isRecord(value)) throw new Error("glossary.json: expected an object.");
  const result: Glossary = {};
  for (const [term, raw] of Object.entries(value)) {
    if (!term.trim() || !isRecord(raw)) throw new Error(`glossary.json: invalid term "${term}".`);
    if (!Object.hasOwn(raw, "lug") || !Object.hasOwn(raw, "nyn") || !Object.hasOwn(raw, "ach")) {
      throw new Error(`glossary.json: "${term}" must have lug, nyn and ach.`);
    }
    if (typeof raw.lug !== "string" || typeof raw.nyn !== "string" || typeof raw.ach !== "string") {
      throw new Error(`glossary.json: "${term}" targets must be strings.`);
    }
    result[term] = { lug: raw.lug, nyn: raw.nyn, ach: raw.ach };
  }
  return result;
}

export function glossaryWarnings(
  english: string,
  translation: string,
  language: "lug" | "nyn" | "ach",
  glossary: Glossary,
): string[] {
  const warnings: string[] = [];
  for (const [term, targets] of Object.entries(glossary)) {
    const target = targets[language].trim();
    if (!target) continue;
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const englishPattern = new RegExp(`\\b${escaped}\\b`, "i");
    if (englishPattern.test(english) && !translation.includes(target)) {
      warnings.push(`Glossary WARNING: "${term}" should use "${target}".`);
    }
  }
  return warnings;
}
