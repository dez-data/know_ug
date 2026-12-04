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
import { localizedHref, getLanguageName, type Language } from "@/lib/languages";
import { t, type TranslationKey } from "@/lib/i18n";
import { craneConfig } from "@/lib/crane/config";
import type {
  CraneErrorCode,
  CraneResponse,
} from "@/lib/crane/types";

export function CranePanelShell({
  lang,
  children,
  composer,
  messagesRef,
  preview = false,
}: {
  lang: Language;
  children: ReactNode;
  composer?: ReactNode;
  messagesRef?: RefObject<HTMLDivElement | null>;
  preview?: boolean;
}) {
  return (
    <section
      className={`crane-panel${preview ? " crane-panel--preview" : ""}`}
      aria-label={t(lang, "crane.name")}
    >
      <FlagStripe className="crane-panel-stripe" />
      <header className="crane-panel-header">
        <div className="crane-panel-brand">
          <span className="crane-panel-bird">
            <Icon name="bird" size={24} />
          </span>
          <div className="crane-panel-brand-copy">
            <h2>{t(lang, "crane.name")}</h2>
            <p>{t(lang, "crane.subtitle")}</p>
          </div>
        </div>
        <LanguageSwitcher lang={lang} variant="crane" />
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

export function CraneMessage({
  lang,
  children,
}: {
  lang: Language;
  children: ReactNode;
}) {
  return (
    <article className="crane-message">
      <strong className="crane-message-label">{t(lang, "crane.name")}</strong>
      <div className="crane-message-copy">{children}</div>
    </article>
  );
}

export function UserMessage({ text }: { text: string }) {
  return <div className="crane-user-message">{text}</div>;
}

export function WelcomeMessage({ lang }: { lang: Language }) {
  return (
    <CraneMessage lang={lang}>
      <p>{t(lang, "crane.welcome")}</p>
    </CraneMessage>
  );
}

export function SuggestionChips({
  lang,
  questions,
  onSelect,
  label,
}: {
  lang: Language;
  questions: string[];
  onSelect: (question: string) => void;
  label?: string;
}) {
  return (
    <div
      aria-label={label ?? t(lang, "crane.try")}
      className="crane-suggestions"
      role="group"
    >
      {label && <p className="crane-suggestions-label">{label}</p>}
      <div className="crane-suggestion-list">
        {questions.map((question) => (
          <button
            className="crane-suggestion"
            key={question}
            onClick={() => onSelect(question)}
            type="button"
          >
            <span>{question}</span>
            <Icon name="right" size={20} />
          </button>
        ))}
      </div>
    </div>
  );
}

export function ThinkingMessage({ lang }: { lang: Language }) {
  return (
    <CraneMessage lang={lang}>
      <div className="crane-thinking">
        <span className="crane-thinking-squares" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <p>{t(lang, "crane.thinking")}</p>
      </div>
    </CraneMessage>
  );
}

function getSourceStatusLabel(
  status: CraneResponse["sources"][number]["status"],
  lastVerified: string | null,
  lang: Language,
): string {
  if (status === "verified") {
    if (!lastVerified) {
      throw new Error("A verified Crane source must include its verification date.");
    }
    return t(lang, "status.verified", { date: formatDate(lastVerified) });
  }
  if (status === "partial") {
    return t(lang, "status.partial");
  }
  return t(lang, "status.unverified");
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
  onSuggestion?: (question: string) => void;
  previewVoiceControls?: boolean;
}) {
  const voiceEnabled = craneConfig.voiceEnabled;
  const questions = response.suggestedQuestions ?? [];

  return (
    <div className="crane-answer">
      <CraneMessage lang={lang}>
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
        {response.kind === "offtopic" && onSuggestion && questions.length > 0 && (
          <SuggestionChips lang={lang} questions={questions} onSelect={onSuggestion} />
        )}
        {response.sources.map((source) => (
          <div className="crane-answer-source" key={source.slug}>
            <div className="crane-answer-source-copy">
              <span>{t(lang, "crane.source")}</span>
              <strong>{source.title}</strong>
            </div>
            <span
              className={`crane-source-status ${sourceStatusTranslationKey(source.status)}`}
            >
              <span className="crane-source-status-marker" aria-hidden="true" />
              {getSourceStatusLabel(source.status, source.lastVerified, lang)}
            </span>
          </div>
        ))}
        {(voiceEnabled || previewVoiceControls) && (
          <button
            aria-label={t(lang, "crane.listen", {
              language: getLanguageName(lang),
            })}
            className="crane-listen-button"
            disabled={!voiceEnabled}
            type="button"
          >
            <Icon name="speaker" size={20} />
            {t(lang, "crane.listen", { language: getLanguageName(lang) })}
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
      <h3>{t(lang, "crane.listening.title")}</h3>
      <p>
        {t(lang, "crane.listening.hint", {
          language: getLanguageName(lang),
        })}
      </p>
      <div className="crane-listening-actions">
        <button
          className="crane-action crane-action--secondary"
          onClick={onCancel}
          type="button"
        >
          {t(lang, "crane.cancel")}
        </button>
        <button
          className="crane-action crane-action--record"
          onClick={onDone}
          type="button"
        >
          {t(lang, "crane.done")}
        </button>
      </div>
      <p className="crane-listening-disclaimer">
        {t(lang, lang === "en" ? "crane.ai" : "crane.ai.translated")}
      </p>
    </div>
  );
}

type ErrorActions = {
  title: TranslationKey;
  body: TranslationKey;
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
  const copy = errorCopy[code];

  return (
    <article className="crane-error-message" role="alert" tabIndex={-1}>
      <h3>{t(lang, copy.title)}</h3>
      <p>{t(lang, copy.body)}</p>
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
                  {t(lang, "crane.error.retry")}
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
                  {t(lang, "crane.error.browse")}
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
                {t(lang, "crane.mic.denied.action")}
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
  const placeholder = disabled
    ? t(lang, "crane.input.busy")
    : t(lang, "crane.input.placeholder");

  return (
    <form
      className={`crane-composer${preview ? " crane-composer--preview" : ""}`}
      onSubmit={onSubmit}
    >
      <div className="crane-composer-controls">
        <input
          aria-label={t(lang, "crane.input.placeholder")}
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
            aria-label={t(lang, "crane.mic")}
            className="crane-composer-mic"
            disabled={disabled || micDisabled}
            onClick={onMic}
            type="button"
          >
            <Icon name="mic" />
          </button>
        )}
        <button
          aria-label={t(lang, "crane.send")}
          className="crane-composer-send"
          disabled={disabled || value.trim().length === 0}
          type="submit"
        >
          <Icon name="send" />
        </button>
      </div>
      <p className="crane-composer-disclaimer">
        {t(lang, lang === "en" ? "crane.ai" : "crane.ai.translated")}
      </p>
    </form>
  );
}
