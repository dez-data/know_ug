import {
  containsOnlyProtectedContent,
  getProtectionFailures,
} from "@/lib/translation/protect";
import type { TranslationEntry } from "@/lib/translation/types";
import type { Language } from "@/lib/languages";
import { translateTextWithChat } from "@/lib/sunbird/chat";
import { SunbirdTranslateError, translateText } from "@/lib/sunbird/translate";
import {
  loadTranslationGlossary,
  type PromptVariant,
} from "@/lib/sunbird/prompts";
import {
  getExistingEntry,
  loadTranslationTargets,
  removeTranslationEntry,
  saveTranslationEntry,
  sourceHash,
  today,
  type TranslationTarget,
} from "./translation-data";

type Options = {
  lang: Exclude<Language, "en">;
  only?: "ui" | "guides";
  limit?: number;
  force: boolean;
  overwriteMachine: boolean;
  dryRun: boolean;
  yes: boolean;
  engine: "translate" | "chat";
  promptVariant: PromptVariant;
};

const requestSpacingMs = 300;

function parseOptions(args: string[]): Options {
  const values = new Map<string, string>();
  const flags = new Set<string>();

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (
      argument === "--force" ||
      argument === "--dry-run" ||
      argument === "--yes" ||
      argument === "--overwrite-machine"
    ) {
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

  const language = values.get("--lang");
  if (language !== "lug" && language !== "nyn" && language !== "ach") {
    throw new Error("--lang must be lug, nyn, or ach.");
  }
  const only = values.get("--only");
  if (only !== undefined && only !== "ui" && only !== "guides") {
    throw new Error("--only must be ui or guides.");
  }
  const engine = values.get("--engine") ?? "translate";
  if (engine !== "translate" && engine !== "chat") {
    throw new Error("--engine must be translate or chat.");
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
  if (engine === "translate" && values.has("--prompt-variant")) {
    throw new Error("--prompt-variant is only used with --engine chat.");
  }
  if (
    engine === "chat" &&
    promptVariant === "examples" &&
    language !== "lug"
  ) {
    throw new Error(
      'The "examples" prompt variant currently supports Luganda only.',
    );
  }

  const rawLimit = values.get("--limit");
  let limit: number | undefined;
  if (rawLimit !== undefined) {
    limit = Number(rawLimit);
    if (!Number.isInteger(limit) || limit < 1) {
      throw new Error("--limit must be a positive integer.");
    }
  }
  if (flags.has("--yes") && flags.has("--dry-run")) {
    throw new Error("Use either --yes or --dry-run, not both.");
  }

  return {
    lang: language,
    only,
    limit,
    force: flags.has("--force"),
    overwriteMachine: flags.has("--overwrite-machine"),
    dryRun: flags.has("--dry-run"),
    yes: flags.has("--yes"),
    engine,
    promptVariant,
  };
}

type Plan = {
  pending: TranslationTarget[];
  protectedOnly: TranslationTarget[];
  protectedOnlyCount: number;
  reviewedSourceChanges: Array<{
    target: TranslationTarget;
    entry: TranslationEntry;
  }>;
};

function buildPlan(
  targets: TranslationTarget[],
  force: boolean,
  overwriteMachine: boolean,
): Plan {
  const pending: TranslationTarget[] = [];
  const protectedOnly: TranslationTarget[] = [];
  const reviewedSourceChanges: Plan["reviewedSourceChanges"] = [];

  for (const target of targets) {
    const entry = getExistingEntry(target);
    const currentHash = sourceHash(target.english);
    if (entry?.status === "reviewed") {
      if (entry.sourceHash !== currentHash) {
        reviewedSourceChanges.push({
          target,
          entry: { ...entry, sourceHash: currentHash, needsReview: true },
        });
      }
      continue;
    }
    if (containsOnlyProtectedContent(target.english)) {
      if (entry) {
        protectedOnly.push(target);
      }
      continue;
    }
    if (!entry) {
      pending.push(target);
      continue;
    }
    if (entry.sourceHash !== currentHash || force || overwriteMachine) {
      pending.push(target);
    }
  }

  return {
    pending,
    protectedOnly,
    protectedOnlyCount: targets.filter((target) =>
      containsOnlyProtectedContent(target.english),
    ).length,
    reviewedSourceChanges,
  };
}

let nextStartAt = 0;
let requestGate: Promise<void> = Promise.resolve();

async function waitForRequestSlot(): Promise<void> {
  let release = () => {};
  const previous = requestGate;
  requestGate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await previous;
  const wait = Math.max(0, nextStartAt - Date.now());
  if (wait > 0) {
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
  nextStartAt = Date.now() + requestSpacingMs;
  release();
}

async function translateWithRateLimitRetry(
  text: string,
  options: Options,
  glossary?: ReturnType<typeof loadTranslationGlossary>,
) {
  for (let rateLimitCount = 0; ; rateLimitCount += 1) {
    await waitForRequestSlot();
    try {
      if (options.engine === "chat") {
        return await translateTextWithChat({
          text,
          target: options.lang,
          promptVariant: options.promptVariant,
          glossary,
        });
      }
      return await translateText({ text, target: options.lang });
    } catch (error) {
      if (
        error instanceof SunbirdTranslateError &&
        error.code === "rate_limit" &&
        rateLimitCount === 0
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

function createEntry(
  text: string,
  target: TranslationTarget,
  needsReview: boolean,
): TranslationEntry {
  return {
    text,
    sourceHash: sourceHash(target.english),
    status: "machine",
    needsReview,
    translatedOn: today(),
  };
}

async function run(): Promise<void> {
  const options = parseOptions(process.argv.slice(2));
  const targets = loadTranslationTargets(options.lang, options.only);
  const plan = buildPlan(
    targets,
    options.force,
    options.overwriteMachine,
  );
  const pending = options.limit
    ? plan.pending.slice(0, options.limit)
    : plan.pending;

  console.log(`API requests planned: ${pending.length}`);
  console.log(`Strings needing translation: ${plan.pending.length}`);
  console.log(`Engine: ${options.engine}`);
  if (options.engine === "chat") {
    console.log(`Chat prompt variant: ${options.promptVariant}`);
  }
  console.log(`Protected-only strings skipped: ${plan.protectedOnlyCount}`);
  console.log(
    `Reviewed entries needing review: ${plan.reviewedSourceChanges.length}`,
  );

  if (!options.yes || options.dryRun) {
    console.log("No API requests made. Re-run with --yes to translate.");
    return;
  }

  if (pending.length > 0 && !process.env.SUNBIRD_API_TOKEN) {
    throw new Error("SUNBIRD_API_TOKEN is not configured in .env.local.");
  }
  const glossary =
    options.engine === "chat" && options.promptVariant === "glossary"
      ? loadTranslationGlossary()
      : undefined;

  for (const { target, entry } of plan.reviewedSourceChanges) {
    saveTranslationEntry(target, entry);
    console.log(`Marked for review: ${target.key}`);
  }
  for (const target of plan.protectedOnly) {
    removeTranslationEntry(target);
    console.log(`Skipped protected-only string: ${target.key}`);
  }

  let completed = 0;
  let nextIndex = 0;
  let stopError: Error | undefined;

  async function worker(): Promise<void> {
    while (!stopError) {
      const index = nextIndex;
      nextIndex += 1;
      const target = pending[index];
      if (!target) {
        return;
      }
      try {
        const translated = await translateWithRateLimitRetry(
          target.english,
          options,
          glossary,
        );
        const failures = getProtectionFailures(target.english, translated);
        const needsReview = failures.length > 0;
        const entry = createEntry(
          needsReview ? target.english : translated,
          target,
          needsReview,
        );
        saveTranslationEntry(target, entry);
        completed += 1;
        if (needsReview) {
          console.log(`Needs review: ${target.key} (${failures.join(" ")})`);
        } else {
          console.log(`Saved: ${target.key}`);
        }
      } catch (error) {
        const normalized =
          error instanceof Error ? error : new Error(String(error));
        if (
          error instanceof SunbirdTranslateError &&
          error.code === "rate_limit" &&
          !stopError
        ) {
          stopError = new Error(
            `Sunbird rate limiting repeated. Completed ${completed} string(s); stopping.`,
          );
        } else if (
          error instanceof SunbirdTranslateError &&
          error.code === "auth" &&
          !stopError
        ) {
          stopError = new Error(
            `Sunbird authentication failed. Completed ${completed} string(s); stopping.`,
          );
        } else if (!stopError) {
          stopError = new Error(
            `${target.key}: ${normalized.message} Completed ${completed} string(s).`,
          );
        }
        return;
      }
    }
  }

  await Promise.all([worker(), worker()]);
  if (stopError) {
    throw stopError;
  }
  console.log(`Completed ${completed} of ${pending.length} planned translation(s).`);
}

run().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
