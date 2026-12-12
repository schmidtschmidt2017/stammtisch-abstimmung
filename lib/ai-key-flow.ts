import type { EncryptedApiKey, MasterKeys } from "@/lib/ai-key-crypto";
import { checkOpenAiKeyFormat, keyHint, maskApiKey } from "@/lib/ai-key-format";
import type { AiKeyRecord, AiKeyStatus } from "@/lib/ai-summary-fallback";
import { INTL_LOCALE, type Locale } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

/*
 * 014: Speichern und Testen des OpenAI-Keys im Organisator-Bereich
 * (specs/014-ki-openai-fallback, "Server Actions"). Rein - die Action
 * (app/poll/[token]/ai-key-actions.ts) verdrahtet nur. Antworten enthalten
 * nie den Key.
 */

type ValidateResult = "valid" | "model_missing" | "rejected" | "unchecked";

export type AiKeyNotice =
  | "SAVED_VALID"
  | "SAVED_UNCHECKED"
  | "SAVED_MODEL_MISSING"
  | "TEST_VALID"
  | "TEST_UNCHECKED"
  | "TEST_MODEL_MISSING"
  | "REMOVED";
export type AiKeyError =
  | "CONSENT_MISSING"
  | "KEY_FORMAT"
  | "KEY_ADMIN"
  | "KEY_REJECTED"
  | "NO_KEY"
  | "CHECK_LIMITED"
  | "STORAGE_UNAVAILABLE"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "RATE_LIMITED"
  | "UNKNOWN";
export type AiKeyFlowResult = { ok: true; notice: AiKeyNotice } | { error: AiKeyError };

export interface SaveDeps {
  masterKeys(): MasterKeys | null;
  consumeCheck(): Promise<"allowed" | "limited" | "error">;
  validate(apiKey: string): Promise<ValidateResult>;
  encrypt(apiKey: string, master: MasterKeys): EncryptedApiKey;
  upsert(encrypted: EncryptedApiKey, hint: string, status: AiKeyStatus): Promise<boolean>;
}

export async function saveAiKeyFlow(input: { rawKey: string; consent: boolean }, deps: SaveDeps): Promise<AiKeyFlowResult> {
  if (!input.consent) return { error: "CONSENT_MISSING" };
  const apiKey = input.rawKey.trim();
  const format = checkOpenAiKeyFormat(apiKey);
  if (format === "admin") return { error: "KEY_ADMIN" };
  if (format === "format") return { error: "KEY_FORMAT" };
  const master = deps.masterKeys();
  if (!master) return { error: "STORAGE_UNAVAILABLE" };
  const counted = await deps.consumeCheck();
  if (counted === "limited") return { error: "CHECK_LIMITED" };
  if (counted === "error") return { error: "UNKNOWN" };

  const checked = await deps.validate(apiKey);
  // 401: nicht speichern - ein schon hinterlegter Key bleibt unveraendert.
  if (checked === "rejected") return { error: "KEY_REJECTED" };
  const status: AiKeyStatus = checked;
  const saved = await deps.upsert(deps.encrypt(apiKey, master), keyHint(apiKey), status);
  if (!saved) return { error: "UNKNOWN" };
  const notice: Record<typeof status, AiKeyNotice> = {
    valid: "SAVED_VALID",
    model_missing: "SAVED_MODEL_MISSING",
    unchecked: "SAVED_UNCHECKED",
  };
  return { ok: true, notice: notice[status] };
}

export interface TestDeps {
  loadRecord(): Promise<AiKeyRecord | null>;
  masterKeys(): MasterKeys | null;
  decrypt(record: AiKeyRecord, master: MasterKeys): string | null;
  consumeCheck(): Promise<"allowed" | "limited" | "error">;
  validate(apiKey: string): Promise<ValidateResult>;
  /** Nur die Zeile dieser Key-Generation (IV). */
  setStatus(status: Exclude<AiKeyStatus, "unchecked">, loadedIv: string): Promise<void>;
}

/** "Testen" setzt invalid/no_quota/model_missing nach erfolgreicher Pruefung zurueck. */
export async function testAiKeyFlow(deps: TestDeps): Promise<AiKeyFlowResult> {
  const record = await deps.loadRecord();
  if (!record) return { error: "NO_KEY" };
  const master = deps.masterKeys();
  const apiKey = master ? deps.decrypt(record, master) : null;
  if (!apiKey || checkOpenAiKeyFormat(apiKey) !== "ok") return { error: "STORAGE_UNAVAILABLE" };
  const counted = await deps.consumeCheck();
  if (counted === "limited") return { error: "CHECK_LIMITED" };
  if (counted === "error") return { error: "UNKNOWN" };

  const checked = await deps.validate(apiKey);
  if (checked === "valid") {
    await deps.setStatus("valid", record.iv);
    return { ok: true, notice: "TEST_VALID" };
  }
  if (checked === "model_missing") {
    await deps.setStatus("model_missing", record.iv);
    return { ok: true, notice: "TEST_MODEL_MISSING" };
  }
  if (checked === "rejected") {
    await deps.setStatus("invalid", record.iv);
    return { error: "KEY_REJECTED" };
  }
  return { ok: true, notice: "TEST_UNCHECKED" };
}

/** Was der Organisator ueber seinen Key sieht - nie der Key selbst. */
export interface AiKeyView {
  hint: string;
  status: AiKeyStatus;
  checkedAt: string | null;
  updatedAt: string;
  /** false: key_version passt nicht zu den Master-Keys (neu eingeben). */
  usable: boolean;
}


const berlinDate = (iso: string, locale: Locale) =>
  new Intl.DateTimeFormat(INTL_LOCALE[locale], {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Europe/Berlin",
  }).format(new Date(iso));

export function formatAiKeyStatusLine(view: AiKeyView, locale: Locale = "de"): string {
  const t = getMessages(locale).aiKey;
  const head = t.stored(maskApiKey(view.hint));
  if (!view.usable) return `${head} · ${t.unusable}`;
  const when =
    view.status === "unchecked" || !view.checkedAt
      ? t.savedOn(berlinDate(view.updatedAt, locale))
      : t.checkedOn(berlinDate(view.checkedAt, locale));
  return `${head} · ${t.status[view.status]} · ${when}`;
}

/* Texte (Status, Meldungen, Widerruf): lib/i18n/messages (aiKey). */
