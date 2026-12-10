"use client";

import Link from "next/link";
import {
  useEffect,
  type FormEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { FlagStripe, LanguageSwitcher } from "@/components/shared-layout";
import { Icon } from "@/components/icons";
import { formatDate } from "@/lib/format-date";
import { localizedHref, type Language } from "@/lib/languages";
import type { CraneStringKey } from "@/lib/crane/strings-types";
import { useCraneStrings } from "@/components/crane/strings";
import { craneConfig } from "@/lib/crane/config";
import type {
  CraneErrorCode,
  CraneIntent,
  CraneResponse,
} from "@/lib/crane/types";

export function CranePanelShell({
  children,
  composer,
  messagesRef,
  panelRef,
  preview = false,
}: {
  children: ReactNode;
  composer?: ReactNode;
  messagesRef?: RefObject<HTMLDivElement | null>;
  panelRef?: RefObject<HTMLElement | null>;
  preview?: boolean;
}) {
  const strings = useCraneStrings();
  return (
    <section
      className={`crane-panel${preview ? " crane-panel--preview" : ""}`}
      aria-label={strings.t("crane.name")}
      ref={panelRef}
    >
      <FlagStripe className="crane-panel-stripe" />
      <header className="crane-panel-header">
        <div className="crane-panel-brand">
          <span className="crane-panel-bird">
            <Icon name="bird" size={24} />
          </span>
          <div className="crane-panel-brand-copy">
            <h2>{strings.t("crane.name")}</h2>
            <p>{strings.t("crane.subtitle")}</p>
          </div>
        </div>
        <LanguageSwitcher
          languageLabel={strings.languageGroup}
          variant="crane"
        />
      </header>
      <div
        aria-live="polite"
        aria-relevant="additions text"
        className="crane-message-area"
        ref={messagesRef}
        role="log"
        tabIndex={0}
      >
        {children}
      </div>
      {composer}
    </section>
  );
}

export function CraneMessage({ children }: { children: ReactNode }) {
  const strings = useCraneStrings();
  return (
    <article className="crane-message">
      <strong className="crane-message-label">
        {strings.t("crane.name")}
      </strong>
      <div className="crane-message-copy">{children}</div>
    </article>
  );
}

export function UserMessage({ text }: { text: string }) {
  return <div className="crane-user-message">{text}</div>;
}

export function WelcomeMessage() {
  const strings = useCraneStrings();
  return (
    <CraneMessage>
      <p>{strings.t("crane.welcome")}</p>
    </CraneMessage>
  );
}

export function SuggestionChips({
  questions,
  chips,
  onSelect,
  label,
}: {
  questions?: string[];
  chips?: { labelKey: string; intent?: CraneIntent }[];
  onSelect: (question: string, intent?: CraneIntent) => void;
  label?: string;
}) {
  const strings = useCraneStrings();
  const choices: { label: string; intent?: CraneIntent }[] =
    chips?.map((chip) => ({
      label: chip.labelKey,
      intent: chip.intent,
    })) ?? questions?.map((question) => ({ label: question })) ?? [];
  return (
    <div
      aria-label={label ?? strings.t("crane.try")}
      className="crane-suggestions"
      role="group"
    >
      {label && <p className="crane-suggestions-label">{label}</p>}
      <div className="crane-suggestion-list">
        {choices.map((choice) => (
          <button
            className="crane-suggestion"
            key={`${choice.label}:${choice.intent?.slug ?? ""}:${choice.intent?.section ?? ""}`}
            onClick={() => onSelect(choice.label, choice.intent)}
            type="button"
          >
            <span>{choice.label}</span>
            <Icon name="right" size={20} />
          </button>
        ))}
      </div>
    </div>
  );
}

export function ThinkingMessage() {
  const strings = useCraneStrings();
  return (
    <CraneMessage>
      <div className="crane-thinking">
        <span className="crane-thinking-squares" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <p>{strings.t("crane.thinking")}</p>
      </div>
    </CraneMessage>
  );
}

function getSourceStatusLabel(
  status: CraneResponse["sources"][number]["status"],
  lastVerified: string | null,
  translate: ReturnType<typeof useCraneStrings>["t"],
): string {
  if (status === "verified") {
    if (!lastVerified) {
      throw new Error("A verified Crane source must include its verification date.");
    }
    return translate("status.verified", { date: formatDate(lastVerified) });
  }
  if (status === "partial") {
    return translate("status.partial");
  }
  return translate("status.unverified");
}

function sourceStatusTranslationKey(
  status: CraneResponse["sources"][number]["status"],
): string {
  return `crane-source-status--${status}`;
}

export function AnswerMessage({
  lang,
  response,
  onSuggestion,
  previewVoiceControls = false,
}: {
  lang: Language;
  response: CraneResponse;
  onSuggestion?: (question: string, intent?: CraneIntent) => void;
  previewVoiceControls?: boolean;
}) {
  const strings = useCraneStrings();
  const voiceEnabled = craneConfig.voiceEnabled;
  const questions = response.suggestedQuestions ?? [];

  return (
    <div className="crane-answer">
      <CraneMessage>
        <p className="crane-answer-text">{response.text}</p>
        {response.kind === "unverified" && questions.length > 0 && (
          <ul className="crane-answer-questions">
            {questions.map((question) => (
              <li key={question}>
                <strong>{question}</strong>
              </li>
            ))}
          </ul>
        )}
        {response.kind === "answer" && (response.items?.length ?? 0) > 0 && (
          <ul className="crane-answer-questions">
            {response.items?.map((item) => <li key={item}>{item}</li>)}
          </ul>
        )}
        {response.kind === "offtopic" && onSuggestion && questions.length > 0 && (
          <SuggestionChips questions={questions} onSelect={onSuggestion} />
        )}
        {(response.kind === "clarify" || response.kind === "whichGuide") &&
          onSuggestion &&
          (response.chips?.length ?? 0) > 0 && (
            <SuggestionChips chips={response.chips} onSelect={onSuggestion} />
          )}
        {response.sources.map((source) => (
          <div className="crane-answer-source" key={source.slug}>
            <div className="crane-answer-source-copy">
              <span>{strings.t("crane.source")}</span>
              <strong>{source.title}</strong>
            </div>
            <span
              className={`crane-source-status ${sourceStatusTranslationKey(source.status)}`}
            >
              <span className="crane-source-status-marker" aria-hidden="true" />
              {getSourceStatusLabel(
                source.status,
                source.lastVerified,
                strings.t,
              )}
              {source.status === "partial" && source.lastVerified && (
                <time
                  className="crane-source-date"
                  dateTime={source.lastVerified}
                >
                  {formatDate(source.lastVerified)}
                </time>
              )}
            </span>
          </div>
        ))}
        {(voiceEnabled || previewVoiceControls) && (
          <button
            aria-label={strings.t("crane.listen", {
              language: strings.languageName(lang),
            })}
            className="crane-listen-button"
            disabled={!voiceEnabled}
            type="button"
          >
            <Icon name="speaker" size={20} />
            {strings.t("crane.listen", {
              language: strings.languageName(lang),
            })}
          </button>
        )}
      </CraneMessage>
    </div>
  );
}

export function ListeningView({
  lang,
  onCancel,
  onDone,
}: {
  lang: Language;
  onCancel: () => void;
  onDone: () => void;
}) {
  const strings = useCraneStrings();
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onCancel();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onCancel]);

  return (
    <div className="crane-listening-view">
      <div className="crane-listening-mic">
        <Icon name="mic" size={42} />
      </div>
      <div className="crane-waveform" aria-hidden="true">
        {Array.from({ length: 11 }, (_, index) => (
          <span key={index} />
        ))}
      </div>
      <h3>{strings.t("crane.listening.title")}</h3>
      <p>
        {strings.t("crane.listening.hint", {
          language: strings.languageName(lang),
        })}
      </p>
      <div className="crane-listening-actions">
        <button
          className="crane-action crane-action--secondary"
          onClick={onCancel}
          type="button"
        >
          {strings.t("crane.cancel")}
        </button>
        <button
          className="crane-action crane-action--record"
          onClick={onDone}
          type="button"
        >
          {strings.t("crane.done")}
        </button>
      </div>
      <p className="crane-listening-disclaimer">
        {strings.disclaimer(lang)}
      </p>
    </div>
  );
}

type ErrorActions = {
  title: CraneStringKey;
  body: CraneStringKey;
  actions: ("retry" | "browse" | "type")[];
};

const errorCopy: Record<CraneErrorCode, ErrorActions> = {
  unavailable: {
    title: "crane.error.title",
    body: "crane.error.body",
    actions: ["retry", "browse"],
  },
  offline: {
    title: "crane.offline.title",
    body: "crane.offline.body",
    actions: ["retry"],
  },
  ratelimit: {
    title: "crane.limit.title",
    body: "crane.limit.body",
    actions: ["retry"],
  },
  toolong: {
    title: "crane.long.title",
    body: "crane.long.body",
    actions: [],
  },
  mic_denied: {
    title: "crane.mic.denied.title",
    body: "crane.mic.denied.body",
    actions: ["type"],
  },
  stt_failed: {
    title: "crane.stt.failed.title",
    body: "crane.stt.failed.body",
    actions: ["retry", "type"],
  },
  tts_failed: {
    title: "crane.tts.failed.title",
    body: "crane.tts.failed.body",
    actions: [],
  },
  invalid: {
    title: "crane.long.title",
    body: "crane.long.body",
    actions: [],
  },
};

export function ErrorMessage({
  lang,
  code,
  onRetry,
  onBrowse,
  onTypeInstead,
  retryButtonRef,
  typeInsteadButtonRef,
}: {
  lang: Language;
  code: CraneErrorCode;
  onRetry?: () => void;
  onBrowse?: () => void;
  onTypeInstead?: () => void;
  retryButtonRef?: RefObject<HTMLButtonElement | null>;
  typeInsteadButtonRef?: RefObject<HTMLButtonElement | null>;
}) {
  const strings = useCraneStrings();
  const copy = errorCopy[code];

  return (
    <article className="crane-error-message" role="alert" tabIndex={-1}>
      <h3>{strings.t(copy.title)}</h3>
      <p>{strings.t(copy.body)}</p>
      {copy.actions.length > 0 && (
        <div className="crane-error-actions">
          {copy.actions.map((action) => {
            if (action === "retry") {
              return (
                <button
                  className="crane-action crane-action--primary"
                  key={action}
                  onClick={onRetry}
                  ref={retryButtonRef}
                  type="button"
                >
                  {strings.t("crane.error.retry")}
                </button>
              );
            }
            if (action === "browse") {
              return (
                <Link
                  className="crane-action crane-action--secondary"
                  href={localizedHref(lang, "/guides")}
                  key={action}
                  onClick={onBrowse}
                >
                  {strings.t("crane.error.browse")}
                </Link>
              );
            }
            return (
              <button
                className="crane-action crane-action--secondary"
                key={action}
                onClick={onTypeInstead}
                ref={typeInsteadButtonRef}
                type="button"
              >
                {strings.t("crane.mic.denied.action")}
              </button>
            );
          })}
        </div>
      )}
    </article>
  );
}

export function Composer({
  lang,
  value,
  onChange,
  onSubmit,
  onMic,
  inputRef,
  disabled = false,
  showMic = false,
  micDisabled = false,
  preview = false,
}: {
  lang: Language;
  value: string;
  onChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onMic?: () => void;
  inputRef?: RefObject<HTMLInputElement | null>;
  disabled?: boolean;
  showMic?: boolean;
  micDisabled?: boolean;
  preview?: boolean;
}) {
  const strings = useCraneStrings();
  const placeholder = disabled
    ? strings.t("crane.input.busy")
    : strings.t("crane.input.placeholder");

  return (
    <form
      className={`crane-composer${preview ? " crane-composer--preview" : ""}`}
      onSubmit={onSubmit}
    >
      <div className="crane-composer-controls">
        <input
          aria-label={strings.t("crane.input.placeholder")}
          autoComplete="off"
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          ref={inputRef}
          type="text"
          value={value}
        />
        {showMic && (
          <button
            aria-label={strings.t("crane.mic")}
            className="crane-composer-mic"
            disabled={disabled || micDisabled}
            onClick={onMic}
            type="button"
          >
            <Icon name="mic" />
          </button>
        )}
        <button
          aria-label={strings.t("crane.send")}
          className="crane-composer-send"
          disabled={disabled || value.trim().length === 0}
          type="submit"
        >
          <Icon name="send" />
        </button>
      </div>
      <p className="crane-composer-disclaimer">
        {strings.disclaimer(lang)}
      </p>
    </form>
  );
}
