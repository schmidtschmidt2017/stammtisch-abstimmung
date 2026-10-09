import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * 014: Verschluesselung des OpenAI-Keys eines Organisators (AES-256-GCM).
 * Rein (nur node:crypto), darum mit Jest testbar. Der Master-Key kommt aus
 * AI_KEY_ENCRYPTION_KEYS ("2:<base64 32 Byte>,1:<...>", erster = aktuell)
 * und liegt nur in Vercel - die Datenbank sieht nur Chiffrat. Gibt nie
 * Inhalte in Fehlern oder Logs preis.
 */

export interface MasterKeys {
  current: number;
  keys: Map<number, Buffer>;
}

export interface EncryptedApiKey {
  keyVersion: number;
  iv: string;
  authTag: string;
  ciphertext: string;
}

const BASE64_32_BYTES = /^[A-Za-z0-9+/]{43}=$/;

export function parseMasterKeys(env: string | undefined): MasterKeys | null {
  if (!env?.trim()) return null;
  const keys = new Map<number, Buffer>();
  let current: number | null = null;
  for (const entry of env.split(",")) {
    const [versionText, secret] = entry.trim().split(":");
    const version = Number(versionText);
    if (!Number.isInteger(version) || version < 1 || version > 32767) return null;
    if (!secret || !BASE64_32_BYTES.test(secret) || keys.has(version)) return null;
    keys.set(version, Buffer.from(secret, "base64"));
    current ??= version;
  }
  return current === null ? null : { current, keys };
}

/** AAD bindet das Chiffrat an genau diese Abstimmung. */
const aad = (pollId: string) => Buffer.from(`poll_ai_keys:v1:${pollId}:openai`, "utf8");

export function encryptApiKey(plain: string, pollId: string, master: MasterKeys): EncryptedApiKey {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", master.keys.get(master.current)!, iv);
  cipher.setAAD(aad(pollId));
  const ciphertext = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return {
    keyVersion: master.current,
    iv: iv.toString("base64url"),
    authTag: cipher.getAuthTag().toString("base64url"),
    ciphertext: ciphertext.toString("base64url"),
  };
}

/** null bei unbekannter Version, Manipulation, anderer Abstimmung - wirft nie. */
export function decryptApiKey(record: EncryptedApiKey, pollId: string, master: MasterKeys): string | null {
  const key = master.keys.get(record.keyVersion);
  if (!key) return null;
  try {
    const iv = Buffer.from(record.iv, "base64url");
    const tag = Buffer.from(record.authTag, "base64url");
    if (iv.length !== 12 || tag.length !== 16) return null;
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAAD(aad(pollId));
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(Buffer.from(record.ciphertext, "base64url")), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}

// Format und Anzeige ohne Krypto - fuer Client-Komponenten in eigenem Modul.
export { checkOpenAiKeyFormat, keyHint, maskApiKey } from "@/lib/ai-key-format";
