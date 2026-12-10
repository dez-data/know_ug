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
import { useCraneStrings } from "@/components/crane/strings";
import type { CraneErrorCode, CraneResponse } from "@/lib/crane/types";
import type { Guide } from "@/lib/guides";

const errorCodes: CraneErrorCode[] = [
  "unavailable",
  "offline",
  "ratelimit",
  "toolong",
  "mic_denied",
  "stt_failed",
  "tts_failed",
];

function getErrorInput(
  code: CraneErrorCode,
  translate: ReturnType<typeof useCraneStrings>["t"],
  firstQuestion: string,
): string {
  if (code === "offline" || code === "ratelimit" || code === "unavailable") {
    return `/${code}`;
  }
  if (code === "toolong") {
    return translate("crane.long.body");
  }
  return firstQuestion;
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
      <CranePanelShell composer={composer} preview>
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
  const strings = useCraneStrings();
  const previewQuestions = [
    strings.t("crane.chip1"),
    strings.t("crane.chip2"),
    strings.t("crane.chip3"),
    strings.t("crane.chip4"),
  ];
  const previewResponses = {
    notcovered: {
      kind: "notcovered",
      text: strings.t("crane.answer.notcovered"),
      sources: [],
    },
    offtopic: {
      kind: "offtopic",
      text: strings.t("crane.answer.offtopic"),
      sources: [],
      suggestedQuestions: previewQuestions,
    },
  } satisfies Record<"notcovered" | "offtopic", CraneResponse>;
  const [listening, setListening] = useState(true);
  const verifiedResponse: CraneResponse = {
    kind: "answer",
    text: strings.t("crane.answer.intro.bring", {
      guide: verifiedGuide.title,
    }),
    items: verifiedGuide.sections.bring.items,
    sources: [verifiedSource],
  };
  const unverifiedResponse: CraneResponse = {
    kind: "unverified",
    text: strings.t("crane.answer.unverified", { topic: "document list" }),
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
      strings.t("crane.answer.q1"),
      strings.t("crane.answer.q2"),
      strings.t("crane.answer.q3"),
    ],
  };

  return (
    <div className="crane-states-grid">
      <PreviewCard
        composer={<PreviewComposer showMic />}
        title="Welcome"
      >
        <WelcomeMessage />
        <SuggestionChips
          label={strings.t("crane.try")}
          onSelect={() => {}}
          questions={previewQuestions}
        />
      </PreviewCard>
      <PreviewCard
        composer={
          <PreviewComposer
            value={strings.t("crane.input.busy")}
            disabled
            showMic
          />
        }
        title="Thinking"
      >
        <UserMessage text={previewQuestions[0]} />
        <ThinkingMessage />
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
          <WelcomeMessage />
        )}
      </PreviewCard>
      {errorCodes.map((code) => (
        <PreviewCard
          composer={
            <PreviewComposer
              value={getErrorInput(code, strings.t, previewQuestions[0])}
              showMic
            />
          }
          key={code}
          title={`Error: ${code}`}
        >
          <UserMessage text={getErrorInput(code, strings.t, previewQuestions[0])} />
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
