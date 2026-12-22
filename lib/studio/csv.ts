export type CsvRow = { key: string; english: string; translation: string; status: string; notes: string };
const headers = ["key", "english", "translation", "status", "notes"];

function parseCsvLine(line: string): string[] {
  const values: string[] = [];
  let field = "", quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (quoted) {
      if (char === '"' && line[i + 1] === '"') { field += '"'; i += 1; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"' && field === "") quoted = true;
    else if (char === ",") { values.push(field); field = ""; }
    else field += char;
  }
  if (quoted) throw new Error("Unclosed quoted CSV field.");
  values.push(field);
  return values;
}

export function parseTranslationCsv(text: string): CsvRow[] {
  const input = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const lines = input.split("\n").filter((line) => line.trim());
  if (!lines.length) throw new Error("CSV is empty.");
  if (parseCsvLine(lines[0]).join(",") !== headers.join(",")) throw new Error(`CSV headers must be ${headers.join(",")}.`);
  const seen = new Set<string>();
  return lines.slice(1).map((line, index) => {
    const values = parseCsvLine(line);
    if (values.length !== headers.length) throw new Error(`CSV row ${index + 2}: broken column count.`);
    const row = Object.fromEntries(headers.map((headerName, i) => [headerName, values[i]])) as unknown as CsvRow;
    if (!row.key || seen.has(row.key)) throw new Error(`CSV row ${index + 2}: missing or duplicate key.`);
    seen.add(row.key);
    if (!row.translation.trim()) throw new Error(`CSV row ${index + 2}: translation is empty.`);
    return row;
  });
}

export function escapeCsv(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

export function writeTranslationCsv(rows: CsvRow[]): string {
  return [headers.join(","), ...rows.map((row) => headers.map((header) => escapeCsv(row[header as keyof CsvRow])).join(","))].join("\r\n");
}

export function importedCsvStatus(isReviewer: boolean): "reviewed" | "edited" {
  return isReviewer ? "reviewed" : "edited";
}
