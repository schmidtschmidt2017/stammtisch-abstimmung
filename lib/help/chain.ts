import type { HelpCallFailure, HelpKeyError } from "@/lib/help/openai";
import type { HelpSource } from "@/lib/help/messages";
import { parseHelpAnswer } from "@/lib/help/prompt";
import type { HelpHit } from "@/lib/help/search";
import type { KeyEffect, OpenAiFailure } from "@/lib/openai-core";
import type { Locale } from "@/lib/i18n/config";

/*
 * 015: Deterministische RAG-Kette nach deterministic-chain.ts aus dem
 * Workshop (research.md 6): immer einbetten -> Top 4 suchen -> Schwelle ->
 * Antwort mit Quellen. Das Modell entscheidet nicht, ob gesucht wird
 * (FR-012). Rein: App (Key des Organisators) und Pruefbefehl (Betreiber-Key)
 * spritzen nur andere deps ein (FR-018).
 */

export const HELP_TOP_K = 4;
/** Kalibriert 2026-10-09 mit npm run hilfe:pruefen: erwartete Treffer >= 0.527, Ablehnungsfragen <= 0.345 (research.md 7). */
export const HELP_MIN_SIMILARITY = 0.4;
/**
 * 018/FR-009: Fragen auf Englisch, Spanisch oder Franzoesisch treffen die
 * deutschen Abschnitte mit geringerer Aehnlichkeit. Gemessen 2026-12-12 mit
 * dem Golden Set in en/es/fr (24 Fragen + 4 Ablehnungen): erwarteter Treffer
 * immer auf Platz 1 ausser "datenstandort", kleinste Aehnlichkeit 0.328,
 * Ablehnungsfragen <= 0.200. Die zweite Stufe (found=false) bleibt.
 */
export const HELP_MIN_SIMILARITY_OTHER_LANGUAGE = 0.27;

export function helpMinSimilarity(language: Locale = "de"): number {
  return language === "de" ? HELP_MIN_SIMILARITY : HELP_MIN_SIMILARITY_OTHER_LANGUAGE;
}
export const HELP_EMBED_TIMEOUT_MS = 6_000;
export const HELP_SEARCH_TIMEOUT_MS = 4_000;
export const HELP_ANSWER_TIMEOUT_MS = 12_000;
/** Unter dieser Restzeit wird die Antwort nicht mehr angefragt. */
export const HELP_MIN_ANSWER_REMAINING_MS = 4_000;

export interface ChainDeps {
  now(): number;
  embed(text: string, timeoutMs: number): Promise<{ ok: true; vectors: number[][]; requestIds: string[] } | HelpCallFailure>;
  search(vector: number[], count: number, timeoutMs: number): Promise<HelpHit[]>;
  answer(
    question: string,
    hits: HelpHit[],
    timeoutMs: number,
  ): Promise<{ ok: true; text: string | null; refusal: boolean; requestIds: string[] } | HelpCallFailure>;
}

export type HitLog = { id: string; similarity: number };

export type HelpChainResult =
  | { ok: true; outcome: "answered"; text: string; sources: HelpSource[]; hits: HitLog[]; keyEffect: "valid"; requestIds: string[] }
  | {
      ok: true;
      outcome: "refused";
      reason: "threshold" | "model" | "no_valid_source";
      hits: HitLog[];
      /** threshold: nur das Embedding-Modell wurde benutzt -> "unchanged" (Review). */
      keyEffect: "valid" | "unchanged";
      requestIds: string[];
    }
  | {
      ok: false;
      step: "embedding" | "search" | "answer";
      failure: OpenAiFailure | { kind: "search_failed" };
      keyEffect: KeyEffect;
      organizerError?: HelpKeyError;
      config: boolean;
      hits: HitLog[];
      requestIds: string[];
    };

export async function runHelpChain(
  input: { question: string; deadline: number; language?: Locale },
  deps: ChainDeps,
): Promise<HelpChainResult> {
  const remaining = () => input.deadline - deps.now();
  const timeout = (max: number) => Math.max(1, Math.min(max, remaining()));
  const requestIds: string[] = [];

  const embedded = await deps.embed(input.question, timeout(HELP_EMBED_TIMEOUT_MS));
  requestIds.push(...embedded.requestIds);
  if (!embedded.ok) {
    const { failure, keyEffect, organizerError, config } = embedded;
    return { ok: false, step: "embedding", failure, keyEffect, organizerError, config, hits: [], requestIds };
  }

  let found: HelpHit[];
  try {
    found = await deps.search(embedded.vectors[0], HELP_TOP_K, timeout(HELP_SEARCH_TIMEOUT_MS));
  } catch (error) {
    // Zeitueberschreitung ist kein Konfigurationsfehler, alles andere (z. B. Migration fehlt) schon.
    const name = (error as Error)?.name;
    const timedOut = name === "TimeoutError" || name === "AbortError";
    return { ok: false, step: "search", failure: { kind: "search_failed" }, keyEffect: "unchanged", config: !timedOut, hits: [], requestIds };
  }
  const hits = found.map((hit) => ({ id: hit.id, similarity: hit.similarity }));

  // Stufe 1 (FR-013): nichts aehnlich genug -> ablehnen, ohne das Sprachmodell zu fragen.
  const threshold = helpMinSimilarity(input.language);
  const usable = found.filter((hit) => hit.similarity >= threshold).slice(0, HELP_TOP_K);
  // Nur das Embedding-Modell wurde benutzt - ueber das Antwort-Modell sagt das nichts (Review).
  if (!usable.length) return { ok: true, outcome: "refused", reason: "threshold", hits, keyEffect: "unchanged", requestIds };

  if (remaining() < HELP_MIN_ANSWER_REMAINING_MS) {
    return { ok: false, step: "answer", failure: { kind: "deadline" }, keyEffect: "valid", config: false, hits, requestIds };
  }
  const answered = await deps.answer(input.question, usable, timeout(HELP_ANSWER_TIMEOUT_MS));
  requestIds.push(...answered.requestIds);
  if (!answered.ok) {
    const { failure, keyEffect, organizerError, config } = answered;
    return { ok: false, step: "answer", failure, keyEffect, organizerError, config, hits, requestIds };
  }

  // Stufe 2 (FR-014/FR-015): found=false oder keine gueltige Quelle -> Ablehnungstext.
  const parsed = parseHelpAnswer(answered.text, usable);
  if (parsed.kind === "refused") {
    return { ok: true, outcome: "refused", reason: parsed.reason, hits, keyEffect: "valid", requestIds };
  }
  return { ok: true, outcome: "answered", text: parsed.text, sources: parsed.sources, hits, keyEffect: "valid", requestIds };
}
