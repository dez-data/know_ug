import "server-only";

import type { Language } from "@/lib/languages";
import { getCoverage, getKnowledgeBase } from "./kb";

export function retrieve(_question: string, lang: Language) {
  return {
    chunks: getKnowledgeBase(lang).chunks,
    coverage: getCoverage(lang),
  };
}
