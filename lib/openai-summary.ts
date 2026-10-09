import "server-only";

import { parseSummaryResponse, type AiSummary, type AiSummaryError } from "@/lib/ai-summary";
import { CLASSIFY_PROMPT, FIXED_TEXTS, SUMMARY_PROMPTS, type SummaryPromptCategory } from "@/lib/ai-summary-prompts";

/*
 * 014: OpenAI-Fallback der KI-Zusammenfassung mit dem Key des Organisators
 * (specs/014-ki-openai-fallback). Baut den n8n-Workflow nach: Einordnung mit
 * strengem JSON-Schema, dann die passende Zusammenfassung. Die Basis-URL ist
 * fest (keine Variable), Weiterleitungen sind verboten, nichts wird gecacht.
 * Fehler geben nie Key oder Antworttexte von OpenAI preis.
 */

export const OPENAI_RESPONSES_URL = "https://api.openai.com/v1/responses";
const OPENAI_MODELS_URL = "https://api.openai.com/v1/models";
export const DEFAULT_OPENAI_MODEL = "gpt-6-luna";
export const openAiModel = () => process.env.OPENAI_MODEL?.trim() || DEFAULT_OPENAI_MODEL;

const CLASSIFY_TIMEOUT_MS = 10_000;
const SUMMARY_TIMEOUT_MS = 20_000;
/** Unter dieser Restzeit wird die Zusammenfassung nicht mehr gestartet. */
export const MIN_SUMMARY_REMAINING_MS = 8_000;
const VALIDATE_TIMEOUT_MS = 10_000;

type FetchImpl = typeof fetch;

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

export function buildSummaryBody(category: SummaryPromptCategory, pollText: string, model: string) {
  return {
    model,
    store: false,
    reasoning: { effort: "none" },
    temperature: 0.4,
    max_output_tokens: 1200,
    input: SUMMARY_PROMPTS[category](pollText),
  };
}

/** Text aus der Responses-API: reasoning-Items ueberspringen. null = kein output-Array. */
export function extractOutputText(body: unknown): { text: string | null; refusal: boolean; incomplete: boolean } | null {
  if (!body || typeof body !== "object") return null;
  const { output, status } = body as { output?: unknown; status?: unknown };
  if (!Array.isArray(output)) return null;
  if (status === "incomplete") return { text: null, refusal: false, incomplete: true };
  let refusal = false;
  for (const item of output as { type?: string; content?: { type?: string; text?: unknown }[] }[]) {
    if (item?.type !== "message" || !Array.isArray(item.content)) continue;
    for (const part of item.content) {
      if (part?.type === "output_text" && typeof part.text === "string" && part.text.trim()) {
        return { text: part.text, refusal: false, incomplete: false };
      }
      if (part?.type === "refusal") refusal = true;
    }
  }
  return { text: null, refusal, incomplete: false };
}

export type KeyEffect = "valid" | "invalid" | "no_quota" | "model_missing" | "unchanged";
type OrganizerKeyError = Extract<AiSummaryError, "AI_KEY_INVALID" | "AI_KEY_NO_QUOTA" | "AI_KEY_MODEL_MISSING">;

const BILLING_CODES = new Set([
  "credit_balance_exhausted",
  "organization_spend_limit_exceeded",
  "project_spend_limit_exceeded",
  "organization_usage_limit_exceeded",
]);

/** Fehlerzuordnung der Spec: Key-Status, Hinweis fuer den Organisator, Konfigurationsfehler. */
export function classifyOpenAiError(
  status: number,
  body: unknown,
): { keyEffect: KeyEffect; organizerError: OrganizerKeyError | undefined; config: boolean } {
  const error = ((body as { error?: { code?: unknown; type?: unknown } } | null)?.error ?? {}) as { code?: unknown; type?: unknown };
  const code = typeof error.code === "string" ? error.code : undefined;
  const type = typeof error.type === "string" ? error.type : undefined;
  if (status === 401) return { keyEffect: "invalid", organizerError: "AI_KEY_INVALID", config: false };
  if (status === 403) {
    return code === "unsupported_country_region_territory"
      ? { keyEffect: "unchanged", organizerError: undefined, config: true }
      : { keyEffect: "invalid", organizerError: "AI_KEY_INVALID", config: false };
  }
  if (status === 404 && code === "model_not_found") {
    return { keyEffect: "model_missing", organizerError: "AI_KEY_MODEL_MISSING", config: true };
  }
  if (status === 429 && (type === "insufficient_quota" || (code && BILLING_CODES.has(code)))) {
    return { keyEffect: "no_quota", organizerError: "AI_KEY_NO_QUOTA", config: false };
  }
  return { keyEffect: "unchanged", organizerError: undefined, config: status === 400 || status === 404 };
}

export type OpenAiFailure =
  | { kind: "network" | "timeout"; name: string }
  | { kind: "http"; status: number; code?: string; type?: string; retryAfter?: string }
  | { kind: "incomplete" | "unusable" | "refusal" | "deadline" };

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

type CallResult = { ok: true; body: unknown } | { ok: false; failure: OpenAiFailure; keyEffect: KeyEffect; organizerError?: OrganizerKeyError; config: boolean };

async function callResponses(apiKey: string, body: object, timeoutMs: number, fetchImpl: FetchImpl, requestIds: string[]): Promise<CallResult> {
  let response: Response;
  try {
    response = await fetchImpl(OPENAI_RESPONSES_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    // Nur der Name - message/cause koennen Header-Werte enthalten.
    const name = (error as Error)?.name ?? "Error";
    return { ok: false, failure: { kind: name === "TimeoutError" || name === "AbortError" ? "timeout" : "network", name }, keyEffect: "unchanged", config: false };
  }
  const requestId = response.headers.get("x-request-id");
  if (requestId) requestIds.push(requestId);
  let parsed: unknown;
  try {
    parsed = await response.json();
  } catch (error) {
    const name = (error as Error)?.name ?? "Error";
    if (name === "TimeoutError" || name === "AbortError") {
      return { ok: false, failure: { kind: "timeout", name }, keyEffect: "unchanged", config: false };
    }
    return response.ok
      ? { ok: false, failure: { kind: "unusable" }, keyEffect: "unchanged", config: false }
      : { ok: false, failure: { kind: "http", status: response.status }, ...classifyOpenAiError(response.status, null) };
  }
  if (!response.ok) {
    const error = (parsed as { error?: { code?: unknown; type?: unknown } })?.error;
    return {
      ok: false,
      failure: {
        kind: "http",
        status: response.status,
        code: typeof error?.code === "string" ? error.code : undefined,
        type: typeof error?.type === "string" ? error.type : undefined,
        retryAfter: response.headers.get("retry-after") ?? undefined,
      },
      ...classifyOpenAiError(response.status, parsed),
    };
  }
  return { ok: true, body: parsed };
}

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
  fetchImpl?: FetchImpl;
}): Promise<OpenAiResult> {
  const fetchImpl = input.fetchImpl ?? fetch;
  const requestIds: string[] = [];
  const fail = (step: "classify" | "summary", call: Extract<CallResult, { ok: false }>): OpenAiResult => {
    const { failure, keyEffect, organizerError, config } = call;
    return { ok: false, step, failure, keyEffect, organizerError, config, requestIds };
  };

  const classify = await callResponses(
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
  const summaryCall = await callResponses(
    input.apiKey,
    buildSummaryBody(category, input.pollText, input.model),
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
