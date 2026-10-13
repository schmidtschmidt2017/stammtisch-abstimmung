import type { ChainDeps } from "@/lib/help/chain";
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
  fetchImpl?: FetchImpl;
}): ChainDeps {
  const { apiKey, model, search, fetchImpl } = input;
  return {
    now: Date.now,
    embed: (text, timeoutMs) => embedTexts(apiKey, [text], timeoutMs, fetchImpl),
    search,
    answer: (question, hits, timeoutMs) => requestHelpAnswer(apiKey, buildHelpAnswerBody(question, hits, model), timeoutMs, fetchImpl),
  };
}
