import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Admin-Schluessel des Organisators (specs/004-organisator-limits,
 * research.md Punkt 1). Ohne Next.js-Abhaengigkeiten, damit Unit-Tests ihn
 * direkt pruefen koennen.
 */

/** 32 zufaellige Bytes, base64url - 43 Zeichen, sicher in einer URL. */
export function generateAdminKey(): string {
  return randomBytes(32).toString("base64url");
}

/** SHA-256 als 64 Kleinbuchstaben-Hex, so wie in polls.admin_key_hash. */
export function hashAdminKey(key: string): string {
  return createHash("sha256").update(key, "utf8").digest("hex");
}

/**
 * Passt der vorgelegte Schluessel zum gespeicherten Hash (FR-006)? Ohne Hash
 * (Abstimmung vor 004) passt nie etwas.
 */
export function isValidAdminKey(
  key: string | null | undefined,
  hash: string | null | undefined,
): boolean {
  if (!key || !hash) {
    return false;
  }
  const expected = Buffer.from(hash, "hex");
  const actual = Buffer.from(hashAdminKey(key), "hex");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
