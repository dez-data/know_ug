import type { Language } from "@/lib/languages";
import {
  SunbirdTranslateError,
  translateText,
} from "@/lib/sunbird/translate";
import {
  getExistingEntry,
  loadTranslationTargets,
  saveTranslationEntry,
  today,
} from "./translation-data";
import {
  planTranslationSync,
  syncTranslationTargets,
} from "./translation-sync";

type SyncLanguage = Exclude<Language, "en">;
const requestSpacingMs = 300;
let nextRequestAt = 0;

async function translateWithRateLimitRetry(
  text: string,
  language: SyncLanguage,
): Promise<string> {
  for (let retryCount = 0; ; retryCount += 1) {
    const wait = Math.max(0, nextRequestAt - Date.now());
    if (wait > 0) {
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
    nextRequestAt = Date.now() + requestSpacingMs;
    try {
      return await translateText({ text, target: language });
    } catch (error) {
      if (
        error instanceof SunbirdTranslateError &&
        error.code === "rate_limit" &&
        retryCount === 0
      ) {
        await new Promise((resolve) =>
          setTimeout(resolve, error.retryAfterMs ?? 1000),
        );
        continue;
      }
      throw error;
    }
  }
}

function parseOptions(args: string[]): {
  languages: SyncLanguage[];
  yes: boolean;
} {
  let language: string | undefined;
  let yes = false;
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === "--yes") {
      yes = true;
      continue;
    }
    if (argument !== "--lang" || language !== undefined) {
      throw new Error(`Unexpected argument "${argument}".`);
    }
    language = args[index + 1];
    if (!language || language.startsWith("--")) {
      throw new Error("Missing value for --lang.");
    }
    index += 1;
  }
  if (!language || !["lug", "nyn", "ach", "all"].includes(language)) {
    throw new Error("--lang must be lug, nyn, ach, or all.");
  }
  return {
    languages:
      language === "all" ? ["lug", "nyn", "ach"] : [language as SyncLanguage],
    yes,
  };
}

async function run(): Promise<void> {
  const options = parseOptions(process.argv.slice(2));
  const plans = options.languages.map((language) => {
    const targets = loadTranslationTargets(language);
    return {
      language,
      targets,
      pending: planTranslationSync(targets, getExistingEntry),
    };
  });
  const requestCount = plans.reduce((total, plan) => total + plan.pending.length, 0);

  console.log(`Sunbird requests planned: ${requestCount}`);
  for (const plan of plans) {
    console.log(
      `${plan.language}: ${plan.pending.length} stale or missing entr${plan.pending.length === 1 ? "y" : "ies"}.`,
    );
  }
  if (!options.yes) {
    console.log("No API requests made. Re-run with --yes to translate.");
    return;
  }
  if (requestCount === 0) {
    console.log("No stale or missing entries to translate.");
    return;
  }
  if (!process.env.SUNBIRD_API_TOKEN) {
    throw new Error("SUNBIRD_API_TOKEN is not configured in .env.local.");
  }

  let completed = 0;
  for (const plan of plans) {
    const pending = planTranslationSync(plan.targets, getExistingEntry);
    const entries = await syncTranslationTargets({
      targets: plan.targets,
      getEntry: getExistingEntry,
      translate: (text) =>
        translateWithRateLimitRetry(text, plan.language),
      save: saveTranslationEntry,
      translatedOn: today(),
    });
    completed += entries;
    console.log(`${plan.language}: translated ${entries} entr${entries === 1 ? "y" : "ies"}.`);
    for (const target of pending) {
      console.log(`Needs native-speaker review: ${target.key}`);
    }
  }
  console.log(`Completed ${completed} of ${requestCount} planned translations.`);
}

run().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
