/**
 * Eigene Kopfzeile je Abstimmung (specs/012-eigene-kopfzeile). Rein: prueft
 * die Ueberschrift, die auch als Titel im Browser-Tab dient (FR-001).
 */

import { LOCALES, type Locale } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

/** Standard-Ueberschrift auf Deutsch; je Sprache siehe defaultSiteTitle (018). */
export const DEFAULT_SITE_TITLE = "Stammtisch-Abstimmung";

export function defaultSiteTitle(locale: Locale = "de"): string {
  return getMessages(locale).header.defaultTitle;
}
export const MAX_SITE_TITLE_LENGTH = 60;
/** Laengste Seite des Logos nach dem Verkleinern im Browser. */
export const MAX_LOGO_EDGE = 512;

export type SiteTitleError = "SITE_TITLE_TOO_LONG";

/** 018: der Standard in irgendeiner Sprache gilt als Standard. */
const DEFAULT_TITLES = new Set(LOCALES.map((locale) => defaultSiteTitle(locale)));

/** Leer (oder gleich dem Standard in einer der Sprachen) = Standard, gespeichert als null. */
export function normalizeSiteTitle(input: string): { value: string | null } | { error: SiteTitleError } {
  const value = input.trim().replace(/\s+/g, " ");
  if (value.length > MAX_SITE_TITLE_LENGTH) return { error: "SITE_TITLE_TOO_LONG" };
  return { value: value && !DEFAULT_TITLES.has(value) ? value : null };
}

/** Eigene Ueberschrift, sonst der Standard in der Sprache des Betrachters. */
export function resolveSiteTitle(stored: string | null | undefined, locale: Locale = "de"): string {
  return stored?.trim() || defaultSiteTitle(locale);
}
