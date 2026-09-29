/**
 * Eigene Kopfzeile je Abstimmung (specs/012-eigene-kopfzeile). Rein: prueft
 * die Ueberschrift, die auch als Titel im Browser-Tab dient (FR-001).
 */

export const DEFAULT_SITE_TITLE = "Stammtisch-Abstimmung";
export const MAX_SITE_TITLE_LENGTH = 60;
/** Laengste Seite des Logos nach dem Verkleinern im Browser. */
export const MAX_LOGO_EDGE = 512;

export type SiteTitleError = "SITE_TITLE_TOO_LONG";

export const SITE_TITLE_MESSAGES: Record<SiteTitleError, string> = {
  SITE_TITLE_TOO_LONG: `Die Überschrift darf höchstens ${MAX_SITE_TITLE_LENGTH} Zeichen haben.`,
};

/** Leer (oder gleich dem Standard) = Standard, gespeichert als null. */
export function normalizeSiteTitle(input: string): { value: string | null } | { error: SiteTitleError } {
  const value = input.trim().replace(/\s+/g, " ");
  if (value.length > MAX_SITE_TITLE_LENGTH) return { error: "SITE_TITLE_TOO_LONG" };
  return { value: value && value !== DEFAULT_SITE_TITLE ? value : null };
}

export function resolveSiteTitle(stored: string | null | undefined): string {
  return stored?.trim() || DEFAULT_SITE_TITLE;
}
