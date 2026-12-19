import Ajv2020 from "ajv/dist/2020";
import schema from "@/schemas/import.schema.json";

export type ImportResult = { ok: boolean; errors: string[]; guides?: unknown[]; warnings: string[] };

const ajv = new Ajv2020({ allErrors: true, strict: false });
const validate = ajv.compile(schema);

export function stripUtm(url: string): string {
  try {
    const parsed = new URL(url);
    for (const key of [...parsed.searchParams.keys()]) if (key.toLowerCase().startsWith("utm_")) parsed.searchParams.delete(key);
    return parsed.toString();
  } catch { return url; }
}

export function importPayload(text: string, byteLimit = 1024 * 1024): ImportResult {
  const warnings: string[] = [];
  if (Buffer.byteLength(text, "utf8") > byteLimit) return { ok: false, errors: ["Import exceeds 1 MB."], warnings };
  let value: unknown;
  try { value = JSON.parse(text); } catch (error) { return { ok: false, errors: [`Invalid JSON: ${(error as Error).message}`], warnings }; }
  if (typeof value === "object" && value !== null && "guides" in value && Array.isArray((value as { guides: unknown }).guides)) {
    for (const guide of (value as { guides: Array<Record<string, unknown>> }).guides) {
      for (const forbidden of ["sections", "status", "lastVerified", "verifiedBy", "reviewDueDate"]) {
        if (forbidden in guide) warnings.push(`Stripped live field "${forbidden}" from guide ${String(guide.slug)}.`);
        delete guide[forbidden];
      }
    }
  }
  if (!validate(value)) {
    return { ok: false, errors: (validate.errors ?? []).map((e) => `${e.instancePath || "/"} ${e.message}`), warnings };
  }
  const root = value as { guides: Array<Record<string, unknown>> };
  for (const guide of root.guides) {
    const draft = guide.draft as { sections: Record<string, { sources: Array<Record<string, string>> }> };
    for (const section of Object.values(draft.sections)) for (const source of section.sources) source.url = stripUtm(source.url);
  }
  return { ok: true, errors: [], guides: root.guides, warnings };
}

export function sectionDiff(current: unknown, incoming: unknown): { equal:boolean; current:unknown; incoming:unknown } {
  return { equal:JSON.stringify(current) === JSON.stringify(incoming), current, incoming };
}
