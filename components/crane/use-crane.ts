"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { createMockAsker } from "@/lib/crane/mock";
import type {
  CraneErrorCode,
  CraneIntent,
  CraneResponse,
  CraneResult,
} from "@/lib/crane/types";
import type { Guide } from "@/lib/guides";
import type { Language } from "@/lib/languages";
import { useCraneStrings } from "@/components/crane/strings";
import { craneConfig } from "@/lib/crane/config";
import {
  containsLikelyPersonalData,
  createPrivacyResponse,
} from "@/lib/crane/privacy";

export type CraneTranscriptEntry =
  | { id: number; role: "user"; text: string }
  | { id: number; role: "assistant"; response: CraneResponse };

export type CraneView = "welcome" | "thinking" | "answered" | "error" | "listening";

export function useCrane(lang: Language, guides: Guide[]) {
  const strings = useCraneStrings();
  const [view, setView] = useState<CraneView>("welcome");
  const [transcript, setTranscript] = useState<CraneTranscriptEntry[]>([]);
  const [input, setInput] = useState("");
  const [errorCode, setErrorCode] = useState<CraneErrorCode | null>(null);
  const [resumeView, setResumeView] = useState<"welcome" | "answered">("welcome");
  const inFlight = useRef(false);
  const nextId = useRef(0);
  const lastGuideSlug = useRef<string | undefined>(undefined);
  const ask = useMemo(
    () =>
      createMockAsker(guides, (_language, key, vars) =>
        strings.t(key, vars),
      ),
    [guides, strings],
  );

  const sendQuestion = useCallback(
    async (rawQuestion: string, intent?: CraneIntent) => {
      const question = rawQuestion.trim();
      if (!question || inFlight.current) {
        return;
      }

      inFlight.current = true;
      setInput("");
      setErrorCode(null);
      if (containsLikelyPersonalData(question)) {
        setTranscript((current) => [
          ...current,
          {
            id: nextId.current++,
            role: "assistant",
            response: createPrivacyResponse(strings.t("crane.privacy")),
          },
        ]);
        setView("answered");
        inFlight.current = false;
        return;
      }
      setTranscript((current) => [
        ...current,
        { id: nextId.current++, role: "user", text: question },
      ]);
      setView("thinking");

      try {
        let result: CraneResult;
        if (craneConfig.useMock) {
          result = await ask({
            message: question,
            lang,
            ...(intent ? { intent } : {}),
            ...(lastGuideSlug.current
              ? { context: { slug: lastGuideSlug.current } }
              : {}),
          });
        } else {
          const controller = new AbortController();
          const timeout = window.setTimeout(() => controller.abort(), 20_000);
          try {
            const response = await fetch("/api/crane", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                message: question,
                lang,
                ...(intent ? { intent } : {}),
                ...(lastGuideSlug.current
                  ? { context: { slug: lastGuideSlug.current } }
                  : {}),
              }),
              signal: controller.signal,
            });
            if (response.status === 400) {
              result = { code: "toolong" };
            } else if (response.status === 429) {
              result = { code: "ratelimit" };
            } else if (!response.ok) {
              result = { code: "unavailable" };
            } else {
              result = (await response.json()) as CraneResult;
            }
          } finally {
            window.clearTimeout(timeout);
          }
        }
        if ("code" in result) {
          setInput(question);
          setErrorCode(result.code);
          setView("error");
        } else {
          const sourceSlug = result.sources[0]?.slug;
          if (sourceSlug) {
            lastGuideSlug.current = sourceSlug;
          }
          setTranscript((current) => [
            ...current,
            { id: nextId.current++, role: "assistant", response: result },
          ]);
          setView("answered");
        }
      } catch {
        setInput(question);
        setErrorCode(
          !navigator.onLine ? "offline" : "unavailable",
        );
        setView("error");
      } finally {
        inFlight.current = false;
      }
    },
    [ask, lang, strings],
  );

  const submit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      void sendQuestion(input);
    },
    [input, sendQuestion],
  );

  const retry = useCallback(() => {
    void sendQuestion(input);
  }, [input, sendQuestion]);

  const startListening = useCallback(() => {
    setResumeView(view === "answered" ? "answered" : "welcome");
    setView("listening");
  }, [view]);

  const cancelListening = useCallback(() => {
    setView(resumeView);
  }, [resumeView]);

  const doneListening = useCallback(() => {
    setView(resumeView);
  }, [resumeView]);

  const typeInstead = useCallback(() => {
    setView(resumeView);
  }, [resumeView]);

  return {
    view,
    transcript,
    input,
    setInput,
    errorCode,
    sendQuestion,
    submit,
    retry,
    startListening,
    cancelListening,
    doneListening,
    typeInstead,
  };
}

export function useVisualViewportHeight() {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) {
      return;
    }

    const updateHeight = () => {
      document.documentElement.style.setProperty(
        "--visual-viewport-height",
        `${viewport.height}px`,
      );
    };

    updateHeight();
    viewport.addEventListener("resize", updateHeight);
    viewport.addEventListener("scroll", updateHeight);

    return () => {
      viewport.removeEventListener("resize", updateHeight);
      viewport.removeEventListener("scroll", updateHeight);
      document.documentElement.style.removeProperty("--visual-viewport-height");
    };
  }, []);
}
