import type { EncryptedApiKey, MasterKeys } from "@/lib/ai-key-crypto";
import { checkOpenAiKeyFormat, keyHint, maskApiKey } from "@/lib/ai-key-format";
import type { AiKeyRecord, AiKeyStatus } from "@/lib/ai-summary-fallback";
import { POLL_NOT_FOUND_MESSAGE } from "@/lib/access-rules";
import { RATE_LIMIT_MESSAGES } from "@/lib/limits";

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

const STATUS_TEXT: Record<AiKeyStatus, string> = {
  valid: "funktioniert",
  unchecked: "noch nicht geprüft",
  invalid: "von OpenAI abgelehnt – bitte ersetzen",
  no_quota: "Guthaben oder Ausgabenlimit bei OpenAI erschöpft – nach dem Aufladen „Testen“ klicken",
  model_missing: "benötigtes Modell im Konto nicht verfügbar",
};

const berlinDate = (iso: string) =>
  new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Berlin" }).format(new Date(iso));

export function formatAiKeyStatusLine(view: AiKeyView): string {
  const head = `Hinterlegt: ${maskApiKey(view.hint)}`;
  if (!view.usable) return `${head} · Schlüssel kann gerade nicht genutzt werden – bitte neu eingeben`;
  const when =
    view.status === "unchecked" || !view.checkedAt
      ? `gespeichert am ${berlinDate(view.updatedAt)}`
      : `geprüft am ${berlinDate(view.checkedAt)}`;
  return `${head} · ${STATUS_TEXT[view.status]} · ${when}`;
}

/** Notfallablauf (README): einmal anzeigen, bis ein neuer Key gespeichert wird. */
export const AI_KEY_REVOKED_NOTICE =
  "Dein Schlüssel wurde aus Sicherheitsgründen entfernt. Bitte widerrufe ihn in deinem OpenAI-Konto.";

export const AI_KEY_FORM_MESSAGES: Record<AiKeyNotice | AiKeyError, string> = {
  SAVED_VALID: "Gespeichert und geprüft – der Schlüssel funktioniert.",
  SAVED_UNCHECKED:
    "Gespeichert. OpenAI konnte den Schlüssel gerade nicht prüfen. Teste ihn später mit „Testen“ – genutzt wird er nur, wenn unser KI-Dienst ausfällt.",
  SAVED_MODEL_MISSING: "Gespeichert. Hinweis: Das benötigte KI-Modell ist für dieses OpenAI-Konto nicht freigeschaltet.",
  TEST_VALID:
    "Der Schlüssel funktioniert. Ob dein Guthaben reicht, kann dieser Test nicht prüfen. Das zeigt sich erst, wenn der Schlüssel bei einem Ausfall genutzt wird.",
  TEST_UNCHECKED: "OpenAI ist gerade nicht erreichbar. Bitte teste später noch einmal.",
  TEST_MODEL_MISSING: "Hinweis: Das benötigte KI-Modell ist für dieses OpenAI-Konto nicht freigeschaltet.",
  REMOVED: "Schlüssel entfernt. Widerrufe ihn am besten auch in deinem OpenAI-Konto.",
  CONSENT_MISSING: "Bitte bestätige zuerst den Hinweis zur Nutzung deines OpenAI-Kontos.",
  KEY_FORMAT:
    "Das sieht nicht wie ein OpenAI-Schlüssel aus. Er beginnt mit ‚sk-‘ und enthält keine Leerzeichen. Kopiere ihn am besten noch einmal aus deinem OpenAI-Konto.",
  KEY_ADMIN: "Bitte keinen Admin-Schlüssel verwenden, sondern einen normalen Projekt-Schlüssel.",
  KEY_REJECTED: "OpenAI hat diesen Schlüssel abgelehnt. Bitte prüfe ihn.",
  NO_KEY: "Es ist kein Schlüssel hinterlegt.",
  CHECK_LIMITED: RATE_LIMIT_MESSAGES.ai_key_check,
  STORAGE_UNAVAILABLE: "Der Schlüssel kann gerade nicht gespeichert werden. Bitte versuche es später noch einmal.",
  FORBIDDEN: "Nur der Organisator kann den Schlüssel ändern.",
  NOT_FOUND: POLL_NOT_FOUND_MESSAGE,
  RATE_LIMITED: RATE_LIMIT_MESSAGES.write,
  UNKNOWN: "Speichern fehlgeschlagen. Bitte versuche es erneut.",
};
