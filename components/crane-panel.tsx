"use client";

import { useEffect, useRef } from "react";
import { Icon } from "@/components/icons";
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
import { useCrane, useVisualViewportHeight } from "@/components/crane/use-crane";
import { craneConfig } from "@/lib/crane/config";
import type { Guide } from "@/lib/guides";
import type { Language } from "@/lib/languages";
import { useCraneStrings } from "@/components/crane/strings";

export default function CranePanel({
  lang,
  guides,
}: {
  lang: Language;
  guides: Guide[];
}) {
  const strings = useCraneStrings();
  const chat = useCrane(lang, guides);
  const inputRef = useRef<HTMLInputElement>(null);
  const retryButtonRef = useRef<HTMLButtonElement>(null);
  const typeInsteadButtonRef = useRef<HTMLButtonElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);

  useVisualViewportHeight();

  useEffect(() => {
    if (chat.view === "error" && chat.errorCode) {
      if (chat.errorCode === "toolong" || chat.errorCode === "tts_failed") {
        inputRef.current?.focus();
      } else if (chat.errorCode === "mic_denied") {
        typeInsteadButtonRef.current?.focus();
      } else {
        retryButtonRef.current?.focus();
      }
    }
  }, [chat.errorCode, chat.view]);

  useEffect(() => {
    const messages = messagesRef.current;
    if (!messages || (chat.view !== "thinking" && chat.view !== "answered")) {
      return;
    }

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    messages.scrollTo({
      top: messages.scrollHeight,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  }, [chat.transcript, chat.view]);

  const suggestions = [
    strings.t("crane.chip1"),
    strings.t("crane.chip2"),
    strings.t("crane.chip3"),
    strings.t("crane.chip4"),
  ];

  const composer = chat.view === "listening" ? null : (
    <Composer
      disabled={chat.view === "thinking"}
      inputRef={inputRef}
      lang={lang}
      onChange={chat.setInput}
      onMic={chat.startListening}
      onSubmit={chat.submit}
      showMic={craneConfig.voiceEnabled}
      value={chat.input}
    />
  );

  return (
    <CranePanelShell
      composer={composer}
      messagesRef={messagesRef}
    >
      {chat.transcript.length === 0 && chat.view === "welcome" && (
        <>
          <WelcomeMessage />
          <SuggestionChips
            label={strings.t("crane.try")}
            onSelect={(question) => void chat.sendQuestion(question)}
            questions={suggestions}
          />
        </>
      )}
      {chat.transcript.map((entry) =>
        entry.role === "user" ? (
          <UserMessage key={entry.id} text={entry.text} />
        ) : (
          <AnswerMessage
            key={entry.id}
            lang={lang}
            onSuggestion={(question) => void chat.sendQuestion(question)}
            response={entry.response}
          />
        ),
      )}
      {chat.view === "thinking" && <ThinkingMessage />}
      {chat.view === "error" && chat.errorCode && (
        <ErrorMessage
          code={chat.errorCode}
          lang={lang}
          onRetry={chat.retry}
          onTypeInstead={chat.typeInstead}
          retryButtonRef={retryButtonRef}
          typeInsteadButtonRef={typeInsteadButtonRef}
        />
      )}
      {chat.view === "listening" && (
        <ListeningView
          lang={lang}
          onCancel={chat.cancelListening}
          onDone={chat.doneListening}
        />
      )}
    </CranePanelShell>
  );
}

export function CranePage({
  lang,
  guides,
}: {
  lang: Language;
  guides: Guide[];
}) {
  const strings = useCraneStrings();
  return (
    <section className="crane-page">
      <div className="crane-page-intro">
        <div className="crane-page-icon" aria-hidden="true">
          <Icon name="bird" size={48} />
        </div>
        <div className="crane-page-copy">
          <h1>{strings.t("crane.title")}</h1>
          <p className="crane-page-description">{strings.t("crane.intro")}</p>
          <ul className="crane-page-points">
            {(["crane.point1", "crane.point2", "crane.point3"] as const).map(
              (key) => (
                <li key={key}>
                  <span className="crane-point-checkbox" aria-hidden="true">
                    <Icon name="check" size={16} />
                  </span>
                  {strings.t(key)}
                </li>
              ),
            )}
          </ul>
          <p className="crane-page-ai-note">{strings.t("crane.ai")}</p>
        </div>
      </div>
      <CranePanel lang={lang} guides={guides} />
    </section>
  );
}
