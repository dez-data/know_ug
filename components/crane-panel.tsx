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
import type { CraneIntent } from "@/lib/crane/types";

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
  const panelRef = useRef<HTMLElement>(null);

  useVisualViewportHeight();

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) {
      return;
    }
    const updatePanelHeight = () => {
      if (!window.matchMedia("(max-width: 639px)").matches) {
        panel.style.removeProperty("--crane-panel-height");
        return;
      }
      const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
      const top = Math.max(0, panel.getBoundingClientRect().top);
      panel.style.setProperty(
        "--crane-panel-height",
        `${Math.max(0, viewportHeight - top)}px`,
      );
    };

    updatePanelHeight();
    window.addEventListener("resize", updatePanelHeight);
    window.addEventListener("scroll", updatePanelHeight, { passive: true });
    window.visualViewport?.addEventListener("resize", updatePanelHeight);
    return () => {
      window.removeEventListener("resize", updatePanelHeight);
      window.removeEventListener("scroll", updatePanelHeight);
      window.visualViewport?.removeEventListener("resize", updatePanelHeight);
      panel.style.removeProperty("--crane-panel-height");
    };
  }, []);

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

  const suggestions: { labelKey: string; intent?: CraneIntent }[] = [
    {
      labelKey: strings.t("crane.chip1"),
      intent: { slug: "apply-national-id", section: "bring" },
    },
    {
      labelKey: strings.t("crane.chip2"),
      intent: { slug: "register-business-name", section: "where" },
    },
    {
      labelKey: strings.t("crane.chip3"),
      intent: { slug: "apply-passport", section: "time" },
    },
    { labelKey: strings.t("crane.chip4") },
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
      panelRef={panelRef}
    >
      {chat.transcript.length === 0 && chat.view === "welcome" && (
        <>
          <WelcomeMessage />
          <SuggestionChips
            chips={suggestions}
            label={strings.t("crane.try")}
            onSelect={(question, intent) =>
              void chat.sendQuestion(question, intent)
            }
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
            onSuggestion={(question, intent) =>
              void chat.sendQuestion(question, intent)
            }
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
