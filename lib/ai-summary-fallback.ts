import { parseSummaryResponse, type AiSummary, type AiSummaryError, type SummaryRequest } from "@/lib/ai-summary";
import type { EncryptedApiKey, MasterKeys } from "@/lib/ai-key-crypto";
import { checkOpenAiKeyFormat } from "@/lib/ai-key-format";
import { buildPollText, limitForOpenAi, summaryLanguageName } from "@/lib/ai-summary-prompts";
import type { KeyEffect, OpenAiResult } from "@/lib/openai-summary";

/*
 * 014: Ablauf der KI-Zusammenfassung - zuerst n8n, bei Ausfall OpenAI mit dem
 * Key des Organisators (specs/014-ki-openai-fallback, Abschnitt "Ablauf").
 * Rein: alle Seiteneffekte kommen als deps herein, darum jeder Fall mit Jest
 * pruefbar. Die Server Action verdrahtet nur.
 */

export const N8N_TIMEOUT_MS = 25_000;
/** Unter dieser Restzeit wird OpenAI gar nicht erst gestartet (keine Zaehlung). */
export const MIN_FALLBACK_REMAINING_MS = 15_000;

export type N8nOutcome =
  | { kind: "ok"; summary: AiSummary; status: number; ms: number }
  | { kind: "missing_env"; ms: number }
  | { kind: "network" | "timeout"; name: string; ms: number }
  | { kind: "http"; status: number; ms: number }
  | { kind: "unusable"; status: number; ms: number };

/** n8n-Aufruf wie in 013. Ein 2xx mit Text ist immer "ok" - auch bei Kategorie unknown. */
export async function callN8nSummary(input: {
  url: string | undefined;
  secret: string | undefined;
  body: SummaryRequest;
  timeoutMs: number;
  fetchImpl?: typeof fetch;
}): Promise<N8nOutcome> {
  if (!input.url || !input.secret) return { kind: "missing_env", ms: 0 };
  const started = Date.now();
  const ms = () => Date.now() - started;
  const fetchImpl = input.fetchImpl ?? fetch;
  try {
    const response = await fetchImpl(input.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Summary-Key": input.secret },
      body: JSON.stringify(input.body),
      signal: AbortSignal.timeout(Math.max(1, input.timeoutMs)),
      cache: "no-store",
    });
    if (!response.ok) return { kind: "http", status: response.status, ms: ms() };
    // Auch beim Lesen des Bodys kann die Zeit ablaufen -> timeout.
    const summary = parseSummaryResponse(await response.json().catch((error: Error) => {
      if (error?.name === "TimeoutError" || error?.name === "AbortError") throw error;
      return null;
    }));
    return summary ? { kind: "ok", summary, status: response.status, ms: ms() } : { kind: "unusable", status: response.status, ms: ms() };
  } catch (error) {
    const name = (error as Error)?.name ?? "Error";
    return name === "TimeoutError" || name === "AbortError" ? { kind: "timeout", name, ms: ms() } : { kind: "network", name, ms: ms() };
  }
}

export type AiKeyStatus = "valid" | "unchecked" | "invalid" | "no_quota" | "model_missing";
export interface AiKeyRecord extends EncryptedApiKey {
  checkStatus: AiKeyStatus;
}

export type SkipReason =
  | "blocked"
  | "no_key"
  | "invalid"
  | "no_quota"
  | "model_missing"
  | "master_missing"
  | "decrypt_failed"
  | "deadline"
  | "poll_limit"
  | "count_error";

export interface PipelineLogEntry {
  n8n: { kind: N8nOutcome["kind"]; status?: number; name?: string; ms: number };
  fallback: { attempted: boolean; skipReason?: SkipReason };
  openai?: {
    step?: string;
    failure?: string;
    status?: number;
    code?: string;
    type?: string;
    name?: string;
    retryAfter?: string;
    ms: number;
    requestIds: string[];
  };
  provider: "n8n" | "openai" | "none";
  outcome: "ok" | AiSummaryError;
  totalMs: number;
}

export interface PipelineDeps {
  now(): number;
  callN8n(request: SummaryRequest, timeoutMs: number): Promise<N8nOutcome>;
  /** Abstimmungs-ID und Key-Zeile - erst hier geladen, nie ueber PollData. */
  loadKey(): Promise<{ pollId: string; record: AiKeyRecord } | null>;
  masterKeys(): MasterKeys | null;
  decrypt(record: EncryptedApiKey, pollId: string, master: MasterKeys): string | null;
  consumePollLimit(pollId: string): Promise<"allowed" | "limited" | "error">;
  runOpenAi(input: { apiKey: string; pollText: string; deadline: number; language?: string }): Promise<OpenAiResult>;
  /** Nur die Zeile dieser Key-Generation (IV), updated_at bleibt. */
  setKeyStatus(pollId: string, status: Exclude<AiKeyStatus, "unchecked">, loadedIv: string): void | Promise<void>;
  /**
   * Lazy Re-Encrypt mit dem aktuellen Master-Key - schreibt einen geaenderten
   * Status gleich mit, damit sich zwei Updates auf denselben IV nicht ueberholen.
   */
  reencrypt(pollId: string, apiKey: string, loadedIv: string, status?: Exclude<AiKeyStatus, "unchecked">): void | Promise<void>;
  log(entry: PipelineLogEntry): void;
  configError(detail: Record<string, unknown>): void;
}

export type PipelineResult = { ok: true; summary: AiSummary } | { ok: false; error: AiSummaryError };

const ORGANIZER_ERRORS: Record<"invalid" | "no_quota" | "model_missing", AiSummaryError> = {
  invalid: "AI_KEY_INVALID",
  no_quota: "AI_KEY_NO_QUOTA",
  model_missing: "AI_KEY_MODEL_MISSING",
};

export async function runAiSummaryPipeline(
  input: { request: SummaryRequest; viewer: { isOrganizer: boolean; blocked: boolean }; deadline: number },
  deps: PipelineDeps,
): Promise<PipelineResult> {
  const started = deps.now();
  const remaining = () => input.deadline - deps.now();

  const n8n = await deps.callN8n(input.request, Math.min(N8N_TIMEOUT_MS, remaining()));
  const n8nLog = {
    kind: n8n.kind,
    status: "status" in n8n ? n8n.status : undefined,
    name: "name" in n8n ? n8n.name : undefined,
    ms: n8n.ms,
  };
  const finish = (result: PipelineResult, rest: Omit<PipelineLogEntry, "n8n" | "outcome" | "totalMs">): PipelineResult => {
    deps.log({ n8n: n8nLog, ...rest, outcome: result.ok ? "ok" : result.error, totalMs: deps.now() - started });
    return result;
  };

  if (n8n.kind === "ok") {
    return finish({ ok: true, summary: n8n.summary }, { fallback: { attempted: false }, provider: "n8n" });
  }
  if (n8n.kind === "http" && [401, 403, 404].includes(n8n.status)) {
    deps.configError({ source: "n8n", status: n8n.status });
  }

  const skip = (skipReason: SkipReason, error: AiSummaryError = "UNAVAILABLE") =>
    finish({ ok: false, error }, { fallback: { attempted: false, skipReason }, provider: "none" });

  // 014/FR-011: Gesperrte loesen keine Kosten beim Organisator aus.
  if (input.viewer.blocked) return skip("blocked");
  const loaded = await deps.loadKey();
  if (!loaded) return skip("no_key");
  const { pollId, record } = loaded;
  if (record.checkStatus === "invalid" || record.checkStatus === "no_quota" || record.checkStatus === "model_missing") {
    return skip(record.checkStatus, input.viewer.isOrganizer ? ORGANIZER_ERRORS[record.checkStatus] : "UNAVAILABLE");
  }
  const master = deps.masterKeys();
  if (!master) return skip("master_missing");
  const apiKey = deps.decrypt(record, pollId, master);
  if (!apiKey || checkOpenAiKeyFormat(apiKey) !== "ok") {
    deps.configError({ source: "ai-key", reason: "decrypt_failed", pollId, keyVersion: record.keyVersion });
    return skip("decrypt_failed");
  }
  // Genau ein Schreibvorgang auf die Key-Zeile je Anfrage: nach einer Rotation
  // neu verschluesseln (mit evtl. neuem Status), sonst nur den Status setzen.
  const needsReencrypt = record.keyVersion < master.current;
  const writeKey = async (status?: Exclude<AiKeyStatus, "unchecked">) => {
    if (needsReencrypt) await deps.reencrypt(pollId, apiKey, record.iv, status);
    else if (status) await deps.setKeyStatus(pollId, status, record.iv);
  };
  if (remaining() < MIN_FALLBACK_REMAINING_MS) {
    await writeKey();
    return skip("deadline");
  }

  // FR-026: genau einmal je Durchlauf, vor dem ersten OpenAI-Aufruf (fail-closed).
  const counted = await deps.consumePollLimit(pollId);
  if (counted !== "allowed") {
    await writeKey();
    return counted === "limited" ? skip("poll_limit", "POLL_LIMIT") : skip("count_error");
  }

  const openAiStarted = deps.now();
  const result = await deps.runOpenAi({
    apiKey,
    pollText: limitForOpenAi(buildPollText(input.request)),
    deadline: input.deadline,
    language: summaryLanguageName(input.request.language),
  });
  const openAiMs = deps.now() - openAiStarted;
  const effect: KeyEffect = result.keyEffect;
  await writeKey(effect !== "unchanged" && effect !== record.checkStatus ? effect : undefined);

  if (result.ok) {
    return finish(
      { ok: true, summary: result.summary },
      { fallback: { attempted: true }, provider: "openai", openai: { ms: openAiMs, requestIds: result.requestIds } },
    );
  }
  if (result.config) {
    deps.configError({ source: "openai", step: result.step, failure: result.failure });
  }
  const failure = result.failure;
  return finish(
    { ok: false, error: input.viewer.isOrganizer && result.organizerError ? result.organizerError : "UNAVAILABLE" },
    {
      fallback: { attempted: true },
      provider: "openai",
      openai: {
        step: result.step,
        failure: failure.kind,
        status: failure.kind === "http" ? failure.status : undefined,
        code: failure.kind === "http" ? failure.code : undefined,
        type: failure.kind === "http" ? failure.type : undefined,
        retryAfter: failure.kind === "http" ? failure.retryAfter : undefined,
        name: failure.kind === "network" || failure.kind === "timeout" ? failure.name : undefined,
        ms: openAiMs,
        requestIds: result.requestIds,
      },
    },
  );
}
