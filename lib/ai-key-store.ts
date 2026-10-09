import "server-only";

import { encryptApiKey, parseMasterKeys, type EncryptedApiKey } from "@/lib/ai-key-crypto";
import type { AiKeyView } from "@/lib/ai-key-flow";
import type { AiKeyRecord, AiKeyStatus } from "@/lib/ai-summary-fallback";
import { createClient } from "@/lib/supabase/server";

/*
 * 014: Zugriff auf public.poll_ai_keys (Migration 0018). Nur hier wird das
 * Chiffrat gelesen; nichts davon wird gecacht (FR-024). Status-Updates
 * treffen nur die geladene Key-Generation (IV) und lassen updated_at stehen.
 */

/** Was ausserhalb der Entschluesselung je gelesen werden darf. */
export const AI_KEY_PUBLIC_COLUMNS = "key_hint, check_status, checked_at, updated_at, key_version";

let warnedMissingMaster = false;
/** Master-Keys aus Vercel; fehlt die Variable, einmal laut melden (fail-closed). */
export function loadMasterKeys() {
  const master = parseMasterKeys(process.env.AI_KEY_ENCRYPTION_KEYS);
  if (!master && !warnedMissingMaster) {
    warnedMissingMaster = true;
    console.error("AI_KEY_ENCRYPTION_KEYS fehlt oder ungültig");
  }
  return master;
}

type Row = {
  key_version: number;
  iv: string;
  auth_tag: string;
  ciphertext: string;
  check_status: AiKeyStatus;
};

const toRecord = (row: Row): AiKeyRecord => ({
  keyVersion: row.key_version,
  iv: row.iv,
  authTag: row.auth_tag,
  ciphertext: row.ciphertext,
  checkStatus: row.check_status,
});

/** Abstimmungs-ID und Key-Zeile zum Token des Links (nur fuer den Fallback/Test). */
export async function loadAiKeyByToken(pollToken: string): Promise<{ pollId: string; record: AiKeyRecord } | null> {
  const supabase = await createClient();
  const { data: poll } = await supabase.from("polls").select("id").eq("token", pollToken).maybeSingle();
  if (!poll) return null;
  const record = await loadAiKeyRecord(poll.id as string);
  return record ? { pollId: poll.id as string, record } : null;
}

export async function loadAiKeyRecord(pollId: string): Promise<AiKeyRecord | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("poll_ai_keys")
    .select("key_version, iv, auth_tag, ciphertext, check_status")
    .eq("poll_id", pollId)
    .maybeSingle();
  return data ? toRecord(data as Row) : null;
}

/** Fuer den Organisator-Bereich - ohne Chiffrat. */
export async function getAiKeyView(pollId: string): Promise<AiKeyView | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("poll_ai_keys").select(AI_KEY_PUBLIC_COLUMNS).eq("poll_id", pollId).maybeSingle();
  if (!data) return null;
  const row = data as { key_hint: string; check_status: AiKeyStatus; checked_at: string | null; updated_at: string; key_version: number };
  const master = parseMasterKeys(process.env.AI_KEY_ENCRYPTION_KEYS);
  return {
    hint: row.key_hint,
    status: row.check_status,
    checkedAt: row.checked_at,
    updatedAt: row.updated_at,
    usable: Boolean(master?.keys.has(row.key_version)),
  };
}

export async function upsertAiKey(pollId: string, encrypted: EncryptedApiKey, hint: string, status: AiKeyStatus): Promise<boolean> {
  const supabase = await createClient();
  const now = new Date().toISOString();
  const { error } = await supabase.from("poll_ai_keys").upsert({
    poll_id: pollId,
    provider: "openai",
    key_version: encrypted.keyVersion,
    iv: encrypted.iv,
    auth_tag: encrypted.authTag,
    ciphertext: encrypted.ciphertext,
    key_hint: hint,
    check_status: status,
    checked_at: status === "unchecked" ? null : now,
    updated_at: now,
  });
  if (error) {
    console.error("[ai-key] speichern fehlgeschlagen", { pollId, code: error.code });
    return false;
  }
  // Notfall-Hinweis erledigt sich mit einem neuen Key.
  await supabase.from("polls").update({ ai_key_revoked_notice: false }).eq("id", pollId).eq("ai_key_revoked_notice", true);
  return true;
}

/** Notfall-Hinweis fuer den Organisator; Fehler (z. B. Spalte fehlt) = kein Hinweis. */
export async function getAiKeyRevokedNotice(pollId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("polls").select("ai_key_revoked_notice").eq("id", pollId).maybeSingle();
  return !error && data?.ai_key_revoked_notice === true;
}

export async function deleteAiKey(pollId: string): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase.from("poll_ai_keys").delete().eq("poll_id", pollId);
  return !error;
}

export async function setAiKeyStatus(pollId: string, status: Exclude<AiKeyStatus, "unchecked">, loadedIv: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("poll_ai_keys")
    .update({ check_status: status, checked_at: new Date().toISOString() })
    .eq("poll_id", pollId)
    .eq("iv", loadedIv);
  if (error) console.error("[ai-key] Status-Update fehlgeschlagen", { pollId, code: error.code });
}

/**
 * Lazy Re-Encrypt nach einer Rotation des Master-Keys. Ein geaenderter Status
 * wird im selben Update geschrieben (sonst ueberholen sich zwei Updates).
 */
export async function reencryptAiKey(
  pollId: string,
  apiKey: string,
  loadedIv: string,
  status?: Exclude<AiKeyStatus, "unchecked">,
): Promise<void> {
  const master = parseMasterKeys(process.env.AI_KEY_ENCRYPTION_KEYS);
  if (!master) return;
  const encrypted = encryptApiKey(apiKey, pollId, master);
  const supabase = await createClient();
  const { error } = await supabase
    .from("poll_ai_keys")
    .update({
      key_version: encrypted.keyVersion,
      iv: encrypted.iv,
      auth_tag: encrypted.authTag,
      ciphertext: encrypted.ciphertext,
      ...(status ? { check_status: status, checked_at: new Date().toISOString() } : {}),
    })
    .eq("poll_id", pollId)
    .eq("iv", loadedIv);
  if (error) console.error("[ai-key] Neu-Verschluesselung fehlgeschlagen", { pollId, code: error.code });
}
