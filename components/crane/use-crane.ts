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
  CraneResponse,
  CraneResult,
} from "@/lib/crane/types";
import type { Guide } from "@/lib/guides";
import type { Language } from "@/lib/languages";
import { useCraneStrings } from "@/components/crane/strings";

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
  const ask = useMemo(
    () =>
      createMockAsker(guides, (_language, key, vars) =>
        strings.t(key, vars),
      ),
    [guides, strings],
  );

  const sendQuestion = useCallback(
    async (rawQuestion: string) => {
      const question = rawQuestion.trim();
      if (!question || inFlight.current) {
        return;
      }

      inFlight.current = true;
      setInput("");
      setErrorCode(null);
      setTranscript((current) => [
        ...current,
        { id: nextId.current++, role: "user", text: question },
      ]);
      setView("thinking");

      try {
        const result: CraneResult = await ask({ message: question, lang });
        if ("code" in result) {
          setInput(question);
          setErrorCode(result.code);
          setView("error");
        } else {
          setTranscript((current) => [
            ...current,
            { id: nextId.current++, role: "assistant", response: result },
          ]);
          setView("answered");
        }
      } finally {
        inFlight.current = false;
      }
    },
    [ask, lang],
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
