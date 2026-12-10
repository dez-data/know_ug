import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import englishUi from "@/content/ui/en.json";
import type { Language } from "@/lib/languages";
import { translateTextWithChat } from "@/lib/sunbird/chat";
import {
  loadTranslationGlossary,
  type PromptVariant,
} from "@/lib/sunbird/prompts";
import { translateText } from "@/lib/sunbird/translate";

type Options = {
  lang: Exclude<Language, "en">;
  promptVariant: PromptVariant;
  yes: boolean;
};

function parseOptions(args: string[]): Options {
  const values = new Map<string, string>();
  const flags = new Set<string>();
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === "--yes") {
      flags.add(argument);
      continue;
    }
    if (!argument.startsWith("--")) {
      throw new Error(`Unexpected argument "${argument}".`);
    }
    const value = args[index + 1];
    if (!value || value.startsWith("--")) {
      throw new Error(`Missing value for ${argument}.`);
    }
    values.set(argument, value);
    index += 1;
  }

  const lang = values.get("--lang");
  if (lang !== "lug" && lang !== "nyn" && lang !== "ach") {
    throw new Error("--lang must be lug, nyn, or ach.");
  }
  const promptVariant = values.get("--prompt-variant") ?? "documented";
  if (
    promptVariant !== "documented" &&
    promptVariant !== "glossary" &&
    promptVariant !== "examples"
  ) {
    throw new Error(
      "--prompt-variant must be documented, glossary, or examples.",
    );
  }
  if (promptVariant === "examples" && lang !== "lug") {
    throw new Error(
      'The "examples" prompt variant currently supports Luganda only.',
    );
  }
  for (const option of values.keys()) {
    if (option !== "--lang" && option !== "--prompt-variant") {
      throw new Error(`Unexpected option "${option}".`);
    }
  }

  return {
    lang,
    promptVariant,
    yes: flags.has("--yes"),
  };
}

function loadSampleKeys(): string[] {
  const path = join(
    process.cwd(),
    "content",
    "translations",
    "sample-keys.json",
  );
  const keys = JSON.parse(readFileSync(path, "utf8")) as unknown;
  if (
    !Array.isArray(keys) ||
    keys.length === 0 ||
    !keys.every((key) => typeof key === "string" && key.trim() !== "")
  ) {
    throw new Error(`${path}: expected a non-empty array of UI keys.`);
  }
  const seen = new Set<string>();
  for (const key of keys) {
    if (!Object.hasOwn(englishUi, key)) {
      throw new Error(`${path}: unknown English UI key "${key}".`);
    }
    if (seen.has(key)) {
      throw new Error(`${path}: duplicate sample key "${key}".`);
    }
    seen.add(key);
  }
  return keys;
}

function escapeCell(value: string): string {
  return value.replace(/\|/g, "\\|").replace(/\r?\n/g, "<br>");
}

function mergeVariantReport(
  existing: string,
  title: string,
  variant: PromptVariant,
  section: string,
): string {
  const header = `# ${title} translation engine comparison`;
  if (!existing.trim()) {
    return `${header}\n\n${section}\n`;
  }
  if (!existing.startsWith(`${header}\n`)) {
    throw new Error("Existing comparison report has an unexpected heading.");
  }

  const heading = `## Prompt variant: \`${variant}\``;
  const start = existing.indexOf(`${heading}\n`);
  if (start < 0) {
    return `${existing.trimEnd()}\n\n${section}\n`;
  }
  const nextSection = existing.indexOf("\n## Prompt variant: ", start + heading.length);
  const end = nextSection < 0 ? existing.length : nextSection + 1;
  return `${existing.slice(0, start)}${section}\n\n${existing.slice(end)}`;
}

async function run(): Promise<void> {
  const options = parseOptions(process.argv.slice(2));
  const keys = loadSampleKeys();
  const requestCount = keys.length * 2;
  console.log(`API requests planned: ${requestCount}`);
  console.log(`Sample strings: ${keys.length}`);
  console.log(`Prompt variant: ${options.promptVariant}`);
  if (!options.yes) {
    console.log("No API requests made. Re-run with --yes to compare.");
    return;
  }
  if (!process.env.SUNBIRD_API_TOKEN) {
    throw new Error("SUNBIRD_API_TOKEN is not configured in .env.local.");
  }

  const glossary =
    options.promptVariant === "glossary"
      ? loadTranslationGlossary()
      : undefined;
  const rows: Array<{ english: string; translate: string; chat: string }> = [];
  for (const key of keys) {
    const english = englishUi[key as keyof typeof englishUi];
    try {
      const translate = await translateText({
        text: english,
        target: options.lang,
        maxAttempts: 1,
      });
      const chat = await translateTextWithChat({
        text: english,
        target: options.lang,
        promptVariant: options.promptVariant,
        glossary,
      });
      rows.push({ english, translate, chat });
    } catch (error) {
      throw new Error(
        `${key}: ${error instanceof Error ? error.message : String(error)} Comparison stopped; no report was written.`,
      );
    }
  }

  const targetName = {
    lug: "Luganda",
    nyn: "Runyankole",
    ach: "Acholi",
  }[options.lang];
  const section = [
    `## Prompt variant: \`${options.promptVariant}\``,
    "",
    `Engine B prompt variant: \`${options.promptVariant}\`.`,
    "",
    "| English | Engine A: translate endpoint | Engine B: chat completions |",
    "| --- | --- | --- |",
    ...rows.map(
      (row) =>
        `| ${escapeCell(row.english)} | ${escapeCell(row.translate)} | ${escapeCell(row.chat)} |`,
    ),
  ].join("\n");
  const output = join(
    process.cwd(),
    "content",
    "translations",
    "compare",
    `${options.lang}.md`,
  );
  mkdirSync(join(process.cwd(), "content", "translations", "compare"), {
    recursive: true,
  });
  const existing = existsSync(output) ? readFileSync(output, "utf8") : "";
  const markdown = mergeVariantReport(
    existing,
    targetName,
    options.promptVariant,
    section,
  );
  writeFileSync(output, markdown, "utf8");
  console.log(`Saved comparison to ${output}.`);
  console.log(`Completed ${rows.length * 2} of ${requestCount} API requests.`);
}

run().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
