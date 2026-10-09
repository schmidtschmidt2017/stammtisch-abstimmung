/**
 * 014: Format und Anzeige eines OpenAI-Keys - ohne node:crypto, damit auch
 * Client-Komponenten es nutzen koennen (tests/unit/client-bundle.test.ts).
 */

export const keyHint = (plain: string) => plain.slice(-4);
export const maskApiKey = (plain: string) => `sk-…${keyHint(plain)}`;

const OPENAI_KEY_FORMAT = /^sk-[A-Za-z0-9_-]{20,250}$/;

/** "admin" zuerst: Admin-Keys passen sonst auch auf das allgemeine Format. */
export function checkOpenAiKeyFormat(value: string): "ok" | "format" | "admin" {
  if (value.startsWith("sk-admin-")) return "admin";
  return OPENAI_KEY_FORMAT.test(value) ? "ok" : "format";
}
