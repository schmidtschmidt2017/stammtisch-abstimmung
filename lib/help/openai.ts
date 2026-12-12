import { buildHelpInput, helpAnswerSchema, helpInstructions } from "@/lib/help/prompt";
import type { Locale } from "@/lib/i18n/config";
import type { HelpHit } from "@/lib/help/search";
import {
  classifyOpenAiError,
  extractOutputText,
  OPENAI_RESPONSES_URL,
  postOpenAiJson,
  type FetchImpl,
  type KeyEffect,
  type OpenAiFailure,
} from "@/lib/openai-core";

/*
 * 015: OpenAI-Aufrufe der Hilfe (specs/015-rag-hilfe-chat/contracts/
 * openai-requests.md). Ohne "server-only", damit die lokalen Skripte dieselben
 * Aufrufe nutzen (FR-018); der Key kommt immer als Parameter.
 */

export const HELP_EMBEDDING_MODEL = "text-embedding-3-small";
export const HELP_EMBEDDING_DIMENSIONS = 1536;
export const OPENAI_EMBEDDINGS_URL = "https://api.openai.com/v1/embeddings";

export type HelpStep = "embedding" | "answer";
export type HelpKeyError = "AI_KEY_INVALID" | "AI_KEY_NO_QUOTA" | "AI_KEY_MODEL_MISSING" | "EMBEDDING_MODEL_MISSING";

export interface HelpCallFailure {
  ok: false;
  failure: OpenAiFailure;
  keyEffect: KeyEffect;
  organizerError?: HelpKeyError;
  config: boolean;
  requestIds: string[];
}

/**
 * Fehlerzuordnung je Schritt: fehlt nur der Zugriff auf das Embedding-Modell,
 * bleibt der Key-Status unveraendert - die Zusammenfassung aus 014 kann
 * trotzdem funktionieren (research.md 9).
 */
export function classifyHelpOpenAiError(
  step: HelpStep,
  status: number,
  body: unknown,
): { keyEffect: KeyEffect; organizerError: HelpKeyError | undefined; config: boolean } {
  const code = (body as { error?: { code?: unknown } } | null)?.error?.code;
  if (step === "embedding" && (status === 403 || status === 404) && code === "model_not_found") {
    return { keyEffect: "unchanged", organizerError: "EMBEDDING_MODEL_MISSING", config: false };
  }
  // Fehlende Rechte nur fuer Embeddings (eingeschraenkter Projekt-Key): der Key kann fuer die
  // Zusammenfassung trotzdem taugen. Nur ein wirklich ungueltiger Key wird invalid (Review).
  if (
    step === "embedding" &&
    (status === 401 || status === 403) &&
    code !== "invalid_api_key" &&
    code !== "unsupported_country_region_territory"
  ) {
    return { keyEffect: "unchanged", organizerError: "EMBEDDING_MODEL_MISSING", config: false };
  }
  return classifyOpenAiError(status, body);
}

/** Fehler von postOpenAiJson je Schritt neu zuordnen (nur Status/code/type, nie Body). */
export function helpFailure(
  step: HelpStep,
  call: { failure: OpenAiFailure; keyEffect: KeyEffect; config: boolean; organizerError?: HelpKeyError },
  requestIds: string[],
): HelpCallFailure {
  if (call.failure.kind !== "http") {
    return { ok: false, failure: call.failure, keyEffect: call.keyEffect, organizerError: call.organizerError, config: call.config, requestIds };
  }
  const { status, code, type } = call.failure;
  return { ok: false, failure: call.failure, ...classifyHelpOpenAiError(step, status, { error: { code, type } }), requestIds };
}

/** FR-032: genau diese Felder - keine Kennungen. */
export function buildEmbeddingBody(input: string | string[]) {
  return { model: HELP_EMBEDDING_MODEL, input, encoding_format: "float" as const };
}

/** Ein Aufruf fuer alle Texte; Vektoren in der Reihenfolge der Eingabe. */
export async function embedTexts(
  apiKey: string,
  texts: string[],
  timeoutMs: number,
  fetchImpl: FetchImpl = fetch,
): Promise<{ ok: true; vectors: number[][]; requestIds: string[] } | HelpCallFailure> {
  const requestIds: string[] = [];
  const call = await postOpenAiJson(OPENAI_EMBEDDINGS_URL, apiKey, buildEmbeddingBody(texts), timeoutMs, fetchImpl, requestIds);
  if (!call.ok) return helpFailure("embedding", call, requestIds);

  const data = (call.body as { data?: { index?: unknown; embedding?: unknown }[] } | null)?.data;
  const unusable: HelpCallFailure = { ok: false, failure: { kind: "unusable" }, keyEffect: "unchanged", config: false, requestIds };
  if (!Array.isArray(data) || data.length !== texts.length) return unusable;
  const sorted = [...data].sort((a, b) => Number(a.index) - Number(b.index));
  const vectors: number[][] = [];
  for (const row of sorted) {
    const embedding = row?.embedding;
    if (!Array.isArray(embedding) || embedding.length !== HELP_EMBEDDING_DIMENSIONS || !embedding.every((v) => typeof v === "number")) {
      return unusable;
    }
    vectors.push(embedding as number[]);
  }
  return { ok: true, vectors, requestIds };
}

/** FR-032: genau diese Felder - keine Kennungen, nie gespeichert (store: false). */
export function buildHelpAnswerBody(
  question: string,
  hits: Pick<HelpHit, "docTitle" | "heading" | "content">[],
  model: string,
  language: Locale = "de",
) {
  return {
    model,
    store: false,
    reasoning: { effort: "none" },
    temperature: 0,
    max_output_tokens: 500,
    instructions: helpInstructions(language),
    input: buildHelpInput(question, hits),
    text: { format: { type: "json_schema", name: "help_answer", strict: true, schema: helpAnswerSchema(language) } },
  };
}

/** Antwort ueber die Responses-API; der Text wird erst in parseHelpAnswer geprueft. */
export async function requestHelpAnswer(
  apiKey: string,
  body: object,
  timeoutMs: number,
  fetchImpl: FetchImpl = fetch,
): Promise<{ ok: true; text: string | null; refusal: boolean; requestIds: string[] } | HelpCallFailure> {
  const requestIds: string[] = [];
  const call = await postOpenAiJson(OPENAI_RESPONSES_URL, apiKey, body, timeoutMs, fetchImpl, requestIds);
  if (!call.ok) return helpFailure("answer", call, requestIds);
  const output = extractOutputText(call.body);
  if (!output) return { ok: false, failure: { kind: "unusable" }, keyEffect: "unchanged", config: false, requestIds };
  if (output.incomplete) return { ok: false, failure: { kind: "incomplete" }, keyEffect: "unchanged", config: false, requestIds };
  return { ok: true, text: output.text, refusal: output.refusal, requestIds };
}
