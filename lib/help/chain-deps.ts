import type { ChainDeps } from "@/lib/help/chain";
import type { Locale } from "@/lib/i18n/config";
import { buildHelpAnswerBody, embedTexts, requestHelpAnswer } from "@/lib/help/openai";
import type { FetchImpl } from "@/lib/openai-core";

/*
 * 015/FR-018: Eine Verdrahtung der RAG-Kette fuer App (Key des Organisators)
 * und Pruefbefehl (Betreiber-Key) - so prueft hilfe:pruefen genau die Kette
 * von Production (Code-Review T056). Rein, ohne "server-only".
 */
export function createHelpChainDeps(input: {
  apiKey: string;
  model: string;
  search: ChainDeps["search"];
  /** 018/FR-009: Sprache der Antwort (Standard Deutsch). */
  language?: Locale;
  fetchImpl?: FetchImpl;
}): ChainDeps {
  const { apiKey, model, search, language, fetchImpl } = input;
  return {
    now: Date.now,
    embed: (text, timeoutMs) => embedTexts(apiKey, [text], timeoutMs, fetchImpl),
    search,
    answer: (question, hits, timeoutMs) => requestHelpAnswer(apiKey, buildHelpAnswerBody(question, hits, model, language), timeoutMs, fetchImpl),
  };
}
