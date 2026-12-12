import "server-only";

import { parseSummaryResponse, type AiSummary, type AiSummaryError } from "@/lib/ai-summary";
import {
  classifyOpenAiError,
  DEFAULT_OPENAI_MODEL,
  extractOutputText,
  openAiModel,
  OPENAI_RESPONSES_URL,
  postOpenAiJson,
  type CallResult,
  type FetchImpl,
  type KeyEffect,
  type OpenAiFailure,
  type OrganizerKeyError,
} from "@/lib/openai-core";
import { CLASSIFY_PROMPT, FIXED_TEXTS, SUMMARY_PROMPTS, type SummaryPromptCategory } from "@/lib/ai-summary-prompts";

/*
 * 014: OpenAI-Fallback der KI-Zusammenfassung mit dem Key des Organisators
 * (specs/014-ki-openai-fallback). Baut den n8n-Workflow nach: Einordnung mit
 * strengem JSON-Schema, dann die passende Zusammenfassung. Die Basis-URL ist
 * fest (keine Variable), Weiterleitungen sind verboten, nichts wird gecacht.
 * Fehler geben nie Key oder Antworttexte von OpenAI preis.
 */

// 014-Importe bleiben gueltig: die reinen Bausteine liegen seit 015 in lib/openai-core.ts.
export { classifyOpenAiError, DEFAULT_OPENAI_MODEL, extractOutputText, openAiModel, OPENAI_RESPONSES_URL };
export type { KeyEffect, OpenAiFailure };

const OPENAI_MODELS_URL = "https://api.openai.com/v1/models";

const CLASSIFY_TIMEOUT_MS = 10_000;
const SUMMARY_TIMEOUT_MS = 20_000;
/** Unter dieser Restzeit wird die Zusammenfassung nicht mehr gestartet. */
export const MIN_SUMMARY_REMAINING_MS = 8_000;
const VALIDATE_TIMEOUT_MS = 10_000;

const CATEGORY_SCHEMA = {
  type: "object",
  properties: {
    category: { type: "string", enum: ["clear_favorite", "close_race", "controversial", "low_participation"] },
    reason: { type: "string", description: "Ein Satz Begruendung auf Deutsch" },
  },
  required: ["category", "reason"],
  additionalProperties: false,
} as const;

/** FR-030: nur diese Felder - keine Kennungen, keine IP, keine Metadaten. */
export function buildClassifyBody(pollText: string, model: string) {
  return {
    model,
    store: false,
    reasoning: { effort: "none" },
    temperature: 0,
    max_output_tokens: 300,
    input: CLASSIFY_PROMPT(pollText),
    text: { format: { type: "json_schema", name: "poll_category", strict: true, schema: CATEGORY_SCHEMA } },
  };
}

export function buildSummaryBody(category: SummaryPromptCategory, pollText: string, model: string, language?: string) {
  return {
    model,
    store: false,
    reasoning: { effort: "none" },
    temperature: 0.4,
    max_output_tokens: 1200,
    input: SUMMARY_PROMPTS[category](pollText, language),
  };
}

export type OpenAiResult =
  | { ok: true; summary: AiSummary; keyEffect: "valid"; requestIds: string[] }
  | {
      ok: false;
      step: "classify" | "summary";
      failure: OpenAiFailure;
      keyEffect: KeyEffect;
      organizerError?: OrganizerKeyError;
      config: boolean;
      requestIds: string[];
    };

const remaining = (deadline: number) => deadline - Date.now();

/**
 * Ein OpenAI-Durchlauf: Einordnung, bei low_participation fester Text, sonst
 * die Zusammenfassung der Kategorie. Keine Wiederholungen (FR-010).
 */
export async function runOpenAiSummary(input: {
  apiKey: string;
  pollText: string;
  model: string;
  deadline: number;
  /** 018: Name der Sprache fuer den Prompt (summaryLanguageName). */
  language?: string;
  fetchImpl?: FetchImpl;
}): Promise<OpenAiResult> {
  const fetchImpl = input.fetchImpl ?? fetch;
  const requestIds: string[] = [];
  const fail = (step: "classify" | "summary", call: Extract<CallResult, { ok: false }>): OpenAiResult => {
    const { failure, keyEffect, organizerError, config } = call;
    return { ok: false, step, failure, keyEffect, organizerError, config, requestIds };
  };

  const classify = await postOpenAiJson(
    OPENAI_RESPONSES_URL,
    input.apiKey,
    buildClassifyBody(input.pollText, input.model),
    Math.max(1, Math.min(CLASSIFY_TIMEOUT_MS, remaining(input.deadline))),
    fetchImpl,
    requestIds,
  );
  if (!classify.ok) return fail("classify", classify);
  const classified = extractOutputText(classify.body);
  if (!classified) return fail("classify", { ok: false, failure: { kind: "unusable" }, keyEffect: "unchanged", config: false });
  if (classified.incomplete) return fail("classify", { ok: false, failure: { kind: "incomplete" }, keyEffect: "unchanged", config: false });

  let category: string | undefined;
  try {
    category = (JSON.parse(classified.text ?? "") as { category?: unknown }).category as string | undefined;
  } catch {
    category = undefined;
  }
  if (category === "low_participation") {
    return { ok: true, summary: { category: "low_participation", summary: FIXED_TEXTS.low_participation }, keyEffect: "valid", requestIds };
  }
  if (category !== "clear_favorite" && category !== "close_race" && category !== "controversial") {
    // Wie der Switch-Ausgang "extra" in n8n: der Key funktioniert, die Einordnung nicht.
    return { ok: true, summary: { category: "unknown", summary: FIXED_TEXTS.unknown }, keyEffect: "valid", requestIds };
  }

  if (remaining(input.deadline) < MIN_SUMMARY_REMAINING_MS) {
    return fail("summary", { ok: false, failure: { kind: "deadline" }, keyEffect: "unchanged", config: false });
  }
  const summaryCall = await postOpenAiJson(
    OPENAI_RESPONSES_URL,
    input.apiKey,
    buildSummaryBody(category, input.pollText, input.model, input.language),
    Math.max(1, Math.min(SUMMARY_TIMEOUT_MS, remaining(input.deadline))),
    fetchImpl,
    requestIds,
  );
  if (!summaryCall.ok) return fail("summary", summaryCall);
  const written = extractOutputText(summaryCall.body);
  if (!written) return fail("summary", { ok: false, failure: { kind: "unusable" }, keyEffect: "unchanged", config: false });
  if (written.incomplete) return fail("summary", { ok: false, failure: { kind: "incomplete" }, keyEffect: "unchanged", config: false });
  const summary = parseSummaryResponse({ category, summary: written.text ?? "" });
  if (!summary) {
    return fail("summary", { ok: false, failure: { kind: written.refusal ? "refusal" : "unusable" }, keyEffect: "valid", config: false });
  }
  return { ok: true, summary, keyEffect: "valid", requestIds };
}

/** Pruefung beim Speichern/Testen: authentifiziert der Key, ist das Modell da? */
export async function validateOpenAiKey(
  apiKey: string,
  model: string,
  fetchImpl: FetchImpl = fetch,
): Promise<"valid" | "model_missing" | "rejected" | "unchecked"> {
  try {
    const response = await fetchImpl(OPENAI_MODELS_URL, {
      method: "GET",
      headers: { Authorization: `Bearer ${apiKey}` },
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(VALIDATE_TIMEOUT_MS),
    });
    if (response.status === 401) return "rejected";
    if (!response.ok) return "unchecked";
    const body = (await response.json().catch(() => null)) as { data?: { id?: unknown }[] } | null;
    if (!Array.isArray(body?.data)) return "unchecked";
    return body.data.some((entry) => entry?.id === model) ? "valid" : "model_missing";
  } catch {
    return "unchecked";
  }
}
