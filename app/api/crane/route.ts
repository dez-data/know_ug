import {
  createTranslationScope,
  type TranslationScope,
} from "@/lib/i18n";
import { getCraneStrings } from "@/lib/crane/strings";
import { composeCraneResponse } from "@/lib/crane/compose";
import { matchCraneIntent } from "@/lib/crane/intents";
import {
  containsLikelyPersonalData,
  createPrivacyResponse,
} from "@/lib/crane/privacy";
import {
  createRateLimiter,
  hashVisitorIp,
} from "@/lib/crane/rate-limiter";
import { craneConfig } from "@/lib/crane/config";
import type {
  CraneError,
  CraneIntent,
  CraneLanguage,
  CraneResponse,
} from "@/lib/crane/types";
import { guideSectionKeys, type GuideSectionKey } from "@/lib/guide-sections";
import { getAllGuides, getGuide, type Guide } from "@/lib/guides";
import { isLanguage } from "@/lib/languages";
import { localizeGuide } from "@/lib/guide-localization";
import { translateText } from "@/lib/sunbird/translate";

export const runtime = "nodejs";

const maxBodyBytes = 2048;
const sectionLabels = {
  bring: "six.bring",
  fees: "six.fees",
  where: "six.where",
  time: "six.time",
  rejection: "six.rejection",
} as const satisfies Record<GuideSectionKey, string>;

type ParsedRequest = {
  message: string;
  lang: CraneLanguage;
  intent?: CraneIntent;
  context?: { slug: string };
};

type HttpResult =
  | { status: 200; body: CraneResponse }
  | { status: 400 | 429 | 503; body: { error: CraneError } };

function logRequest(
  outcome: string,
  kind: CraneResponse["kind"] | null,
  startedAt: number,
  sunbirdCalled: boolean,
): void {
  console.info(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      outcome,
      responseKind: kind,
      latencyMs: Date.now() - startedAt,
      sunbirdCalled,
    }),
  );
}

function errorResult(
  status: 400 | 429 | 503,
  code: CraneError["code"],
): HttpResult {
  return { status, body: { error: { code } } };
}

function jsonResponse(result: HttpResult): Response {
  return Response.json(result.body, { status: result.status });
}

function hasSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) {
    return true;
  }
  try {
    const originUrl = new URL(origin);
    const requestUrl = new URL(request.url);
    const siteHost =
      request.headers.get("x-forwarded-host") ??
      request.headers.get("host") ??
      requestUrl.host;
    return (
      (originUrl.protocol === "http:" || originUrl.protocol === "https:") &&
      originUrl.host.toLowerCase() === siteHost.toLowerCase()
    );
  } catch {
    return false;
  }
}

async function readJsonBody(request: Request): Promise<unknown> {
  const contentLength = request.headers.get("content-length");
  if (contentLength !== null && Number(contentLength) >= maxBodyBytes) {
    throw new Error("body-too-large");
  }
  if (!request.body) {
    throw new Error("invalid-body");
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    totalBytes += value.byteLength;
    if (totalBytes >= maxBodyBytes) {
      await reader.cancel();
      throw new Error("body-too-large");
    }
    chunks.push(value);
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder().decode(bytes)) as unknown;
  } catch {
    throw new Error("invalid-body");
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseRequest(value: unknown): ParsedRequest | undefined {
  if (
    !isRecord(value) ||
    typeof value.message !== "string" ||
    typeof value.lang !== "string" ||
    !isLanguage(value.lang)
  ) {
    return undefined;
  }
  const message = value.message.trim();
  if (!message || message.length > craneConfig.maxQuestionLength) {
    return undefined;
  }

  let intent: CraneIntent | undefined;
  if (value.intent !== undefined) {
    if (
      !isRecord(value.intent) ||
      typeof value.intent.slug !== "string" ||
      typeof value.intent.section !== "string" ||
      !guideSectionKeys.includes(value.intent.section as GuideSectionKey) ||
      !getGuide(value.intent.slug)
    ) {
      return undefined;
    }
    intent = {
      slug: value.intent.slug,
      section: value.intent.section as GuideSectionKey,
    };
  }

  let context: { slug: string } | undefined;
  if (value.context !== undefined) {
    if (
      !isRecord(value.context) ||
      typeof value.context.slug !== "string" ||
      !getGuide(value.context.slug)
    ) {
      return undefined;
    }
    context = { slug: value.context.slug };
  }

  return { message, lang: value.lang, intent, context };
}

function sectionChips(
  guide: Guide,
  scope: TranslationScope,
): CraneResponse["chips"] {
  return guideSectionKeys.map((section) => ({
    labelKey: scope.t(sectionLabels[section]),
    intent: { slug: guide.slug, section },
  }));
}

function guideChoiceChips(
  section: GuideSectionKey,
  lang: CraneLanguage,
  report: TranslationScope["report"],
): CraneResponse["chips"] {
  return getAllGuides()
    .filter((guide) => guide.kind === "process")
    .map((guide) => ({
      labelKey: localizeGuide(guide, lang, report, {
        fields: ["title"],
        includeVerifiedItems: false,
      }).title,
      intent: { slug: guide.slug, section },
    }));
}

function buildMatchResponse(
  intent: CraneIntent,
  lang: CraneLanguage,
  strings: Record<string, string>,
  report: ReturnType<typeof createTranslationScope>["report"],
): CraneResponse {
  const guide = getGuide(intent.slug);
  if (!guide) {
    throw new Error("Requested guide does not exist.");
  }
  const localized = localizeGuide(guide, lang, report);
  return composeCraneResponse({
    guide,
    section: intent.section,
    lang,
    strings,
    translatedTitle: localized.title,
    translatedItems: localized.sections[intent.section].items,
  });
}

function readVisitorIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return (
    request.headers.get("x-real-ip") ??
    forwarded?.split(",")[0]?.trim() ??
    "unknown"
  );
}

function createPrivacyText(lang: CraneLanguage): string {
  const scope = createTranslationScope(lang, ["crane.privacy"]);
  return scope.t("crane.privacy");
}

function isCraneEnabled(): boolean {
  if (process.env.NODE_ENV === "production") {
    return process.env.CRANE_ENABLED === "true";
  }
  return process.env.CRANE_ENABLED !== "false";
}

export async function POST(request: Request): Promise<Response> {
  const startedAt = Date.now();
  let sunbirdCalled = false;
  let responseKind: CraneResponse["kind"] | null = null;
  const finish = (result: HttpResult, outcome: string) => {
    responseKind = result.status === 200 ? result.body.kind : null;
    logRequest(outcome, responseKind, startedAt, sunbirdCalled);
    return jsonResponse(result);
  };

  if (request.method !== "POST" || !hasSameOrigin(request)) {
    return finish(errorResult(400, "invalid"), "invalid");
  }
  const contentType = request.headers
    .get("content-type")
    ?.split(";", 1)[0]
    .trim()
    .toLowerCase();
  if (contentType !== "application/json") {
    return finish(errorResult(400, "invalid"), "invalid");
  }

  let body: unknown;
  try {
    body = await readJsonBody(request);
  } catch (error) {
    const tooLarge = error instanceof Error && error.message === "body-too-large";
    return finish(errorResult(400, tooLarge ? "toolong" : "invalid"), tooLarge ? "toolong" : "invalid");
  }
  const input = parseRequest(body);
  if (!input) {
    return finish(errorResult(400, "invalid"), "invalid");
  }

  if (containsLikelyPersonalData(input.message)) {
    return finish(
      { status: 200, body: createPrivacyResponse(createPrivacyText(input.lang)) },
      "privacy",
    );
  }

  if (!isCraneEnabled()) {
    return finish(errorResult(503, "unavailable"), "unavailable");
  }

  let limiter;
  try {
    limiter = createRateLimiter();
  } catch {
    return finish(errorResult(503, "unavailable"), "unavailable");
  }
  if (!limiter) {
    return finish(errorResult(503, "unavailable"), "unavailable");
  }

  const needsTranslation = input.lang !== "en" && !input.intent;
  if (needsTranslation && !process.env.SUNBIRD_API_TOKEN) {
    return finish(errorResult(503, "unavailable"), "unavailable");
  }
  let allowed: boolean;
  try {
    allowed = await limiter.consume(
      hashVisitorIp(readVisitorIp(request)),
      needsTranslation,
    );
  } catch {
    return finish(errorResult(503, "unavailable"), "unavailable");
  }
  if (!allowed) {
    return finish(errorResult(429, "ratelimit"), "ratelimit");
  }

  const scope = createTranslationScope(input.lang);
  const craneStrings = getCraneStrings(input.lang, scope);
  const dictionary = Object.fromEntries(
    Object.entries(craneStrings.dictionary).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string",
    ),
  );

  try {
    let response: CraneResponse;
    let intent = input.intent;
    if (!intent) {
      let englishMessage = input.message;
      if (needsTranslation) {
        sunbirdCalled = true;
        englishMessage = await translateText({
          text: input.message,
          source: input.lang,
          target: "en",
          maxAttempts: 1,
        });
      }

      const match = matchCraneIntent(
        englishMessage,
        getAllGuides(),
        input.context?.slug,
      );
      if (match.kind === "matched") {
        intent = { slug: match.slug, section: match.section };
      } else if (match.kind === "clarify") {
        const guide = getGuide(match.slug);
        if (!guide) {
          throw new Error("Matched guide does not exist.");
        }
        const localized = localizeGuide(guide, input.lang, scope.report, {
          fields: ["title"],
          includeVerifiedItems: false,
        });
        response = {
          kind: "clarify",
          text: scope.t("crane.answer.clarify", { guide: localized.title }),
          sources: [],
          chips: sectionChips(guide, scope),
        };
        return finish({ status: 200, body: response }, "ok");
      } else if (match.kind === "whichGuide") {
        response = {
          kind: "whichGuide",
          text: scope.t("crane.answer.whichGuide"),
          sources: [],
          chips: guideChoiceChips(match.section, input.lang, scope.report),
        };
        return finish({ status: 200, body: response }, "ok");
      } else {
        const kind = match.kind;
        response = {
          kind,
          text: scope.t(`crane.answer.${kind}`),
          sources: [],
          ...(kind === "offtopic"
            ? {
                suggestedQuestions: [
                  scope.t("crane.chip1"),
                  scope.t("crane.chip2"),
                  scope.t("crane.chip3"),
                  scope.t("crane.chip4"),
                ],
              }
            : {}),
        };
        return finish({ status: 200, body: response }, "ok");
      }
    }

    response = buildMatchResponse(intent, input.lang, dictionary, scope.report);
    return finish({ status: 200, body: response }, "ok");
  } catch {
    return finish(errorResult(503, "unavailable"), "unavailable");
  }
}
