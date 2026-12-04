"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import {
  AnswerMessage,
  Composer,
  CranePanelShell,
  ErrorMessage,
  ListeningView,
  SuggestionChips,
  ThinkingMessage,
  UserMessage,
  WelcomeMessage,
} from "@/components/crane/messages";
import { t } from "@/lib/i18n";
import type { CraneErrorCode, CraneResponse } from "@/lib/crane/types";
import type { Guide } from "@/lib/guides";

const previewQuestions = [
  t("en", "crane.chip1"),
  t("en", "crane.chip2"),
  t("en", "crane.chip3"),
  t("en", "crane.chip4"),
];

const previewResponses = {
  notcovered: {
    kind: "notcovered",
    text: t("en", "crane.answer.notcovered"),
    sources: [],
  },
  offtopic: {
    kind: "offtopic",
    text: t("en", "crane.answer.offtopic"),
    sources: [],
    suggestedQuestions: previewQuestions,
  },
} satisfies Record<"notcovered" | "offtopic", CraneResponse>;

const errorCodes: CraneErrorCode[] = [
  "unavailable",
  "offline",
  "ratelimit",
  "toolong",
  "mic_denied",
  "stt_failed",
  "tts_failed",
];

function getErrorInput(code: CraneErrorCode): string {
  if (code === "offline" || code === "ratelimit" || code === "unavailable") {
    return `/${code}`;
  }
  if (code === "toolong") {
    return t("en", "crane.long.body");
  }
  return previewQuestions[0];
}

function PreviewComposer({
  value = "",
  disabled = false,
  showMic = false,
}: {
  value?: string;
  disabled?: boolean;
  showMic?: boolean;
}) {
  const onSubmit = (event: FormEvent<HTMLFormElement>) => event.preventDefault();

  return (
    <Composer
      disabled={disabled}
      lang="en"
      micDisabled={disabled}
      onChange={() => {}}
      onSubmit={onSubmit}
      showMic={showMic}
      value={value}
      preview
    />
  );
}

function PreviewCard({
  title,
  children,
  composer,
}: {
  title: string;
  children: ReactNode;
  composer?: ReactNode;
}) {
  return (
    <section className="crane-state-card">
      <h2>{title}</h2>
      <CranePanelShell composer={composer} lang="en" preview>
        {children}
      </CranePanelShell>
    </section>
  );
}

export default function CraneStatesGallery({
  guide,
  verifiedGuide,
  verifiedSource,
}: {
  guide: Guide;
  verifiedGuide: Guide;
  verifiedSource: CraneResponse["sources"][number];
}) {
  const [listening, setListening] = useState(true);
  const verifiedResponse: CraneResponse = {
    kind: "answer",
    text: verifiedGuide.sections.bring.items.join("\n"),
    topic: "document list",
    sources: [verifiedSource],
  };
  const unverifiedResponse: CraneResponse = {
    kind: "unverified",
    text: t("en", "crane.answer.unverified", { topic: "document list" }),
    topic: "document list",
    sources: [
      {
        slug: guide.slug,
        title: guide.title,
        status: "unverified",
        lastVerified: null,
      },
    ],
    suggestedQuestions: [
      t("en", "crane.answer.q1"),
      t("en", "crane.answer.q2"),
      t("en", "crane.answer.q3"),
    ],
  };

  return (
    <div className="crane-states-grid">
      <PreviewCard
        composer={<PreviewComposer showMic />}
        title="Welcome"
      >
        <WelcomeMessage lang="en" />
        <SuggestionChips
          label={t("en", "crane.try")}
          lang="en"
          onSelect={() => {}}
          questions={previewQuestions}
        />
      </PreviewCard>
      <PreviewCard
        composer={<PreviewComposer value={t("en", "crane.input.busy")} disabled showMic />}
        title="Thinking"
      >
        <UserMessage text={previewQuestions[0]} />
        <ThinkingMessage lang="en" />
      </PreviewCard>
      <PreviewCard
        composer={<PreviewComposer />}
        title="Answer, unverified"
      >
        <UserMessage text={previewQuestions[0]} />
        <AnswerMessage lang="en" response={unverifiedResponse} />
      </PreviewCard>
      <PreviewCard
        composer={<PreviewComposer />}
        title="Answer, verified"
      >
        <UserMessage text={previewQuestions[0]} />
        <AnswerMessage
          lang="en"
          previewVoiceControls
          response={verifiedResponse}
        />
      </PreviewCard>
      <PreviewCard title="Listening">
        {listening ? (
          <ListeningView
            lang="en"
            onCancel={() => setListening(false)}
            onDone={() => setListening(false)}
          />
        ) : (
          <WelcomeMessage lang="en" />
        )}
      </PreviewCard>
      {errorCodes.map((code) => (
        <PreviewCard
          composer={
            <PreviewComposer
              value={getErrorInput(code)}
              showMic
            />
          }
          key={code}
          title={`Error: ${code}`}
        >
          <UserMessage text={getErrorInput(code)} />
          <ErrorMessage
            code={code}
            lang="en"
            onRetry={() => {}}
            onTypeInstead={() => {}}
          />
        </PreviewCard>
      ))}
      <PreviewCard composer={<PreviewComposer />} title="Answer, not covered">
        <AnswerMessage lang="en" response={previewResponses.notcovered} />
      </PreviewCard>
      <PreviewCard composer={<PreviewComposer />} title="Answer, off topic">
        <AnswerMessage
          lang="en"
          onSuggestion={() => {}}
          response={previewResponses.offtopic}
        />
      </PreviewCard>
    </div>
  );
}
