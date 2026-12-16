import Ajv2020 from "ajv/dist/2020";
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

type JsonSchema = Record<string, unknown>;

function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const timestamp = Date.parse(`${value}T00:00:00.000Z`);
  return (
    Number.isFinite(timestamp) &&
    new Date(timestamp).toISOString().slice(0, 10) === value
  );
}

function isHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname !== "";
  } catch {
    return false;
  }
}

const schemasDirectory = resolve(process.cwd(), "schemas");
const guideSchema = JSON.parse(
  readFileSync(join(schemasDirectory, "guide.schema.json"), "utf8"),
) as JsonSchema;
const importSchema = JSON.parse(
  readFileSync(join(schemasDirectory, "import.schema.json"), "utf8"),
) as JsonSchema;

const ajv = new Ajv2020({ allErrors: true, strict: true });
ajv.addFormat("date", isIsoDate);
ajv.addFormat("uri", isHttpsUrl);

const validateGuide = ajv.compile(guideSchema);
const validateImport = ajv.compile(importSchema);

function errorMessages(
  validator: typeof validateGuide,
  value: unknown,
): string[] {
  if (validator(value)) {
    return [];
  }
  return (validator.errors ?? []).map(
    (error) => `${error.instancePath || "/"} ${error.message ?? "is invalid"}`,
  );
}

export function getGuideSchemaErrors(value: unknown): string[] {
  return errorMessages(validateGuide, value);
}

export function getImportSchemaErrors(value: unknown): string[] {
  return errorMessages(validateImport, value);
}

export function validateGuideSchemaFiles(): number {
  const directory = resolve(process.cwd(), "content", "guides");
  const files = readdirSync(directory)
    .filter((name) => name.endsWith(".json"))
    .sort();
  if (files.length === 0) {
    throw new Error("content/guides: no guide JSON files found.");
  }

  for (const name of files) {
    const path = join(directory, name);
    const data: unknown = JSON.parse(readFileSync(path, "utf8"));
    const errors = getGuideSchemaErrors(data);
    if (errors.length > 0) {
      throw new Error(`${path}: ${errors.join("; ")}`);
    }
  }

  const examplePath = resolve(
    process.cwd(),
    "content",
    "import-example",
    "guides.example.json",
  );
  const example: unknown = JSON.parse(readFileSync(examplePath, "utf8"));
  const exampleErrors = getImportSchemaErrors(example);
  if (exampleErrors.length > 0) {
    throw new Error(`${examplePath}: ${exampleErrors.join("; ")}`);
  }

  return files.length;
}
