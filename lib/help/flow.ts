import type { EncryptedApiKey, MasterKeys } from "@/lib/ai-key-crypto";
import { checkOpenAiKeyFormat } from "@/lib/ai-key-format";
import type { AiKeyRecord, AiKeyStatus } from "@/lib/ai-summary-fallback";
import type { HelpChainResult, HitLog } from "@/lib/help/chain";
import type { HelpAnswer, HelpError } from "@/lib/help/messages";

/*
 * 015: Ablauf einer Frage mit dem Key des Organisators
 * (contracts/help-action.md, Schritte 5-11). Rein - die Server Action
 * (app/poll/[token]/help-actions.ts) verdrahtet nur, wie 014 bei
 * runAiSummaryPipeline. Kosten nur nach der fail-closed-Zaehlung.
 */

/** Unter dieser Restzeit wird nicht mehr gezaehlt und nichts gestartet. */
export const HELP_MIN_START_REMAINING_MS = 8_000;

export interface HelpLogEntry {
  outcome: "answered" | "refused" | HelpError;
  refusedBy?: "threshold" | "model" | "no_valid_source";
  questionLength: number;
  hits: HitLog[];
  keyEffect?: string;
  skipReason?: string;
  openai?: { step: string; failure: string; status?: number; code?: string; type?: string; name?: string; requestIds: string[] };
  totalMs: number;
}

export interface FlowDeps {
  now(): number;
  /** Abstimmungs-ID und Key-Zeile des Organisators. */
  loadKey(): Promise<{ pollId: string; record: AiKeyRecord } | null>;
  masterKeys(): MasterKeys | null;
  decrypt(record: EncryptedApiKey, pollId: string, master: MasterKeys): string | null;
  /** Index lesbar und nicht leer (vor der Zaehlung). */
  indexReady(): Promise<boolean>;
  consumePollLimit(pollId: string): Promise<"allowed" | "limited" | "error">;
  runChain(input: { apiKey: string; question: string; deadline: number }): Promise<HelpChainResult>;
  setKeyStatus(pollId: string, status: Exclude<AiKeyStatus, "unchecked">, loadedIv: string): void | Promise<void>;
  reencrypt(pollId: string, apiKey: string, loadedIv: string, status?: Exclude<AiKeyStatus, "unchecked">): void | Promise<void>;
  log(entry: HelpLogEntry): void;
  configError(detail: Record<string, unknown>): void;
}

export type HelpResult = { ok: true; answer: HelpAnswer } | { ok: false; error: HelpError };

const KEY_ERRORS = { invalid: "AI_KEY_INVALID", no_quota: "AI_KEY_NO_QUOTA", model_missing: "AI_KEY_MODEL_MISSING" } as const;

export async function runHelpQuestion(input: { question: string; deadline: number }, deps: FlowDeps): Promise<HelpResult> {
  const started = deps.now();
  const base = { questionLength: input.question.length };
  const done = (result: HelpResult, rest: Partial<HelpLogEntry> = {}): HelpResult => {
    const outcome = result.ok ? (result.answer.kind === "answered" ? "answered" : "refused") : result.error;
    deps.log({ outcome, hits: [], ...base, ...rest, totalMs: deps.now() - started });
    return result;
  };
  const fail = (error: HelpError, skipReason: string) => done({ ok: false, error }, { skipReason });

  // Key und Index-Zustand unabhaengig voneinander - gleichzeitig abfragen (Code-Review T056).
  // indexReady wirft nie (Fehler = false), darum keine unbehandelte Ablehnung bei fruehem Ende.
  const ready = deps.indexReady();
  const loaded = await deps.loadKey();
  if (!loaded) return fail("NO_KEY", "no_key");
  const { pollId, record } = loaded;
  if (record.checkStatus === "invalid" || record.checkStatus === "no_quota" || record.checkStatus === "model_missing") {
    return fail(KEY_ERRORS[record.checkStatus], record.checkStatus);
  }
  const master = deps.masterKeys();
  if (!master) {
    deps.configError({ source: "help", reason: "master_missing" });
    return fail("UNAVAILABLE", "master_missing");
  }
  const apiKey = deps.decrypt(record, pollId, master);
  if (!apiKey || checkOpenAiKeyFormat(apiKey) !== "ok") {
    deps.configError({ source: "help", reason: "decrypt_failed", pollId, keyVersion: record.keyVersion });
    return fail("UNAVAILABLE", "decrypt_failed");
  }

  // Genau ein Schreibvorgang auf die Key-Zeile je Anfrage (wie 014).
  const needsReencrypt = record.keyVersion < master.current;
  const writeKey = async (status?: Exclude<AiKeyStatus, "unchecked">) => {
    if (needsReencrypt) await deps.reencrypt(pollId, apiKey, record.iv, status);
    else if (status) await deps.setKeyStatus(pollId, status, record.iv);
  };

  if (!(await ready)) {
    deps.configError({ source: "help", reason: "index_empty_or_unreadable" });
    await writeKey();
    return fail("UNAVAILABLE", "index_not_ready");
  }
  if (input.deadline - deps.now() < HELP_MIN_START_REMAINING_MS) {
    await writeKey();
    return fail("UNAVAILABLE", "deadline");
  }
  const counted = await deps.consumePollLimit(pollId);
  if (counted !== "allowed") {
    await writeKey();
    return counted === "limited" ? fail("POLL_LIMIT", "poll_limit") : fail("UNAVAILABLE", "count_error");
  }

  const result = await deps.runChain({ apiKey, question: input.question, deadline: input.deadline });
  const effect = result.keyEffect;
  await writeKey(effect !== "unchanged" && effect !== record.checkStatus ? effect : undefined);

  if (result.ok) {
    const answer: HelpAnswer =
      result.outcome === "answered" ? { kind: "answered", text: result.text, sources: result.sources } : { kind: "refused" };
    return done(
      { ok: true, answer },
      { hits: result.hits, keyEffect: effect, refusedBy: result.outcome === "refused" ? result.reason : undefined },
    );
  }
  if (result.config) deps.configError({ source: "help", step: result.step, failure: result.failure.kind });
  const failure = result.failure;
  return done(
    { ok: false, error: result.organizerError ?? "UNAVAILABLE" },
    {
      hits: result.hits,
      keyEffect: effect,
      openai: {
        step: result.step,
        failure: failure.kind,
        status: failure.kind === "http" ? failure.status : undefined,
        code: failure.kind === "http" ? failure.code : undefined,
        type: failure.kind === "http" ? failure.type : undefined,
        name: failure.kind === "network" || failure.kind === "timeout" ? failure.name : undefined,
        requestIds: result.requestIds,
      },
    },
  );
}
