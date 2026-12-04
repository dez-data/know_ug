import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

export type TranslationCsvRow = {
  key: string;
  english: string;
  translation: string;
  status: string;
  notes: string;
};

const columns = ["key", "english", "translation", "status", "notes"] as const;

function escapeCsv(value: string): string {
  return /[",\r\n]/.test(value)
    ? `"${value.replace(/"/g, '""')}"`
    : value;
}

export function writeTranslationCsv(
  path: string,
  rows: TranslationCsvRow[],
): void {
  const contents = [
    columns.join(","),
    ...rows.map((row) =>
      columns.map((column) => escapeCsv(row[column])).join(","),
    ),
  ].join("\r\n");
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `\uFEFF${contents}\r\n`, "utf8");
}

export function parseTranslationCsv(path: string): TranslationCsvRow[] {
  const input = readFileSync(resolve(path), "utf8").replace(/^\uFEFF/, "");
  const records: string[][] = [];
  let record: string[] = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < input.length; index += 1) {
    const character = input[index];
    if (quoted) {
      if (character === '"' && input[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        field += character;
      }
      continue;
    }

    if (character === '"' && field.length === 0) {
      quoted = true;
    } else if (character === ",") {
      record.push(field);
      field = "";
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && input[index + 1] === "\n") {
        index += 1;
      }
      record.push(field);
      field = "";
      if (record.some((value) => value.length > 0)) {
        records.push(record);
      }
      record = [];
    } else {
      field += character;
    }
  }
  if (quoted) {
    throw new Error(`${path}: unclosed quoted CSV field.`);
  }
  if (field.length > 0 || record.length > 0) {
    record.push(field);
    records.push(record);
  }

  const header = records.shift();
  if (!header || header.length !== columns.length || !columns.every(
    (column, index) => header[index] === column,
  )) {
    throw new Error(
      `${path}: expected CSV columns ${columns.join(", ")}.`,
    );
  }

  return records.map((values, index) => {
    if (values.length !== columns.length) {
      throw new Error(
        `${path}: row ${index + 2} has ${values.length} fields; expected ${columns.length}.`,
      );
    }
    return {
      key: values[0],
      english: values[1],
      translation: values[2],
      status: values[3],
      notes: values[4],
    };
  });
}
