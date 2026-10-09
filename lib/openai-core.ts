import type { AiSummaryError } from "@/lib/ai-summary";

/*
 * Reine OpenAI-Bausteine fuer 014 (Zusammenfassung) und 015 (Hilfe).
 * Bewusst OHNE "server-only": die lokalen Skripte (scripts/hilfe-*.ts) laufen
 * in normalem Node, wo server-only beim Import wirft (specs/015-rag-hilfe-chat,
 * research.md 10). Geheimnisse stecken hier keine - der Key kommt als
 * Parameter. Den Browser haelt tests/unit/client-bundle.test.ts fern.
 */

export const OPENAI_RESPONSES_URL = "https://api.openai.com/v1/responses";
export const DEFAULT_OPENAI_MODEL = "gpt-6-luna";
export const openAiModel = () =>
  process.env.OPENAI_MODEL?.trim() || DEFAULT_OPENAI_MODEL;

export type FetchImpl = typeof fetch;

/** Text aus der Responses-API: reasoning-Items ueberspringen. null = kein output-Array. */
export function extractOutputText(
  body: unknown,
): { text: string | null; refusal: boolean; incomplete: boolean } | null {
  if (!body || typeof body !== "object") return null;
  const { output, status } = body as { output?: unknown; status?: unknown };
  if (!Array.isArray(output)) return null;
  if (status === "incomplete")
    return { text: null, refusal: false, incomplete: true };
  let refusal = false;
  for (const item of output as {
    type?: string;
    content?: { type?: string; text?: unknown }[];
  }[]) {
    if (item?.type !== "message" || !Array.isArray(item.content)) continue;
    for (const part of item.content) {
      if (
        part?.type === "output_text" &&
        typeof part.text === "string" &&
        part.text.trim()
      ) {
        return { text: part.text, refusal: false, incomplete: false };
      }
      if (part?.type === "refusal") refusal = true;
    }
  }
  return { text: null, refusal, incomplete: false };
}

export type KeyEffect =
  "valid" | "invalid" | "no_quota" | "model_missing" | "unchanged";
export type OrganizerKeyError = Extract<
  AiSummaryError,
  "AI_KEY_INVALID" | "AI_KEY_NO_QUOTA" | "AI_KEY_MODEL_MISSING"
>;

export const BILLING_CODES = new Set([
  "credit_balance_exhausted",
  "organization_spend_limit_exceeded",
  "project_spend_limit_exceeded",
  "organization_usage_limit_exceeded",
]);

/** Fehlerzuordnung der Spec 014: Key-Status, Hinweis fuer den Organisator, Konfigurationsfehler. */
export function classifyOpenAiError(
  status: number,
  body: unknown,
): {
  keyEffect: KeyEffect;
  organizerError: OrganizerKeyError | undefined;
  config: boolean;
} {
  const error = ((body as { error?: { code?: unknown; type?: unknown } } | null)
    ?.error ?? {}) as { code?: unknown; type?: unknown };
  const code = typeof error.code === "string" ? error.code : undefined;
  const type = typeof error.type === "string" ? error.type : undefined;
  if (status === 401)
    return {
      keyEffect: "invalid",
      organizerError: "AI_KEY_INVALID",
      config: false,
    };
  // 015: Projekt-Keys ohne Zugriff auf das Modell melden 403 (oder 404) model_not_found.
  if ((status === 403 || status === 404) && code === "model_not_found") {
    return {
      keyEffect: "model_missing",
      organizerError: "AI_KEY_MODEL_MISSING",
      config: true,
    };
  }
  if (status === 403) {
    return code === "unsupported_country_region_territory"
      ? { keyEffect: "unchanged", organizerError: undefined, config: true }
      : {
          keyEffect: "invalid",
          organizerError: "AI_KEY_INVALID",
          config: false,
        };
  }
  if (
    status === 429 &&
    (type === "insufficient_quota" || (code && BILLING_CODES.has(code)))
  ) {
    return {
      keyEffect: "no_quota",
      organizerError: "AI_KEY_NO_QUOTA",
      config: false,
    };
  }
  return {
    keyEffect: "unchanged",
    organizerError: undefined,
    config: status === 400 || status === 404,
  };
}

export type OpenAiFailure =
  | { kind: "network" | "timeout"; name: string }
  | {
      kind: "http";
      status: number;
      code?: string;
      type?: string;
      retryAfter?: string;
    }
  | { kind: "incomplete" | "unusable" | "refusal" | "deadline" };

export type CallResult =
  | { ok: true; body: unknown }
  | {
      ok: false;
      failure: OpenAiFailure;
      keyEffect: KeyEffect;
      organizerError?: OrganizerKeyError;
      config: boolean;
    };

/**
 * Ein POST an OpenAI ohne Wiederholung. Feste URL, keine Weiterleitungen,
 * kein Cache. Nach aussen gehen nur Status, code, type und error.name - nie
 * Body, message oder cause (koennen Teile des Keys enthalten).
 */
export async function postOpenAiJson(
  url: string,
  apiKey: string,
  body: object,
  timeoutMs: number,
  fetchImpl: FetchImpl,
  requestIds: string[],
): Promise<CallResult> {
  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(Math.max(1, timeoutMs)),
    });
  } catch (error) {
    const name = (error as Error)?.name ?? "Error";
    return {
      ok: false,
      failure: {
        kind:
          name === "TimeoutError" || name === "AbortError"
            ? "timeout"
            : "network",
        name,
      },
      keyEffect: "unchanged",
      config: false,
    };
  }
  const requestId = response.headers.get("x-request-id");
  if (requestId) requestIds.push(requestId);
  let parsed: unknown;
  try {
    parsed = await response.json();
  } catch (error) {
    const name = (error as Error)?.name ?? "Error";
    if (name === "TimeoutError" || name === "AbortError") {
      return {
        ok: false,
        failure: { kind: "timeout", name },
        keyEffect: "unchanged",
        config: false,
      };
    }
    return response.ok
      ? {
          ok: false,
          failure: { kind: "unusable" },
          keyEffect: "unchanged",
          config: false,
        }
      : {
          ok: false,
          failure: { kind: "http", status: response.status },
          ...classifyOpenAiError(response.status, null),
        };
  }
  if (!response.ok) {
    const error = (parsed as { error?: { code?: unknown; type?: unknown } })
      ?.error;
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
