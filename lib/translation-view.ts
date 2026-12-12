/*
 * 019/021: Anzeige einer Uebersetzung - auch im Browser nutzbar (kein Server-Code).
 */

/** Uebersetzung als Haupttext, das Original nur, wenn es sich unterscheidet. */
export function pickTranslation(
  original: string,
  translated: string | null | undefined,
): { shown: string; original: string | null } {
  if (!translated || translated.trim() === original.trim()) return { shown: original, original: null };
  return { shown: translated, original };
}
