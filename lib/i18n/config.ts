/**
 * Sprachen der App (specs/018-sprachumschaltung). Rein, ohne Next-Importe -
 * nutzbar auf Server und Client.
 */

export const LOCALES = ["de", "en", "es", "fr"] as const;
export type Locale = (typeof LOCALES)[number];

/** FR-001: ohne Cookie und ohne passende Browsersprache. */
export const DEFAULT_LOCALE: Locale = "de";

/** FR-003: gewaehlte Sprache, 1 Jahr (wie die anderen Cookies der App). */
export const LOCALE_COOKIE = "sprache";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** Name jeder Sprache in ihr selbst - so findet jeder seine Sprache in der Liste. */
export const LOCALE_NAMES: Record<Locale, string> = {
  de: "Deutsch",
  en: "English",
  es: "Español",
  fr: "Français",
};

/** Gebietsschema fuer Intl (Datum, Zahlen). en-GB: 24 Stunden und Tag vor Monat wie in Europa. */
export const INTL_LOCALE: Record<Locale, string> = {
  de: "de-DE",
  en: "en-GB",
  es: "es-ES",
  fr: "fr-FR",
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Gespeicherter Wert (z. B. polls.locale) -> Sprache; Unbekanntes = Deutsch. */
export function readLocale(value: unknown): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

/**
 * FR-002: beste unterstuetzte Sprache aus Accept-Language ("en-US,en;q=0.9").
 * Gewichte werden beachtet, Regionen abgeschnitten; q=0 heisst "nicht".
 */
export function matchAcceptLanguage(header: string | null | undefined): Locale | null {
  if (!header) return null;
  const ranked = header
    .split(",")
    .map((part, index) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.map((param) => param.trim()).find((param) => param.startsWith("q="));
      const weight = q ? Number(q.slice(2)) : 1;
      return { language: tag.trim().toLowerCase().split("-")[0], weight: Number.isFinite(weight) ? weight : 0, index };
    })
    .filter((entry) => entry.weight > 0 && isLocale(entry.language))
    // Bei gleichem Gewicht gilt die Reihenfolge im Header.
    .sort((a, b) => b.weight - a.weight || a.index - b.index);
  return ranked.length ? (ranked[0].language as Locale) : null;
}

/** FR-002: Cookie vor Browsersprache vor Deutsch. */
export function resolveLocale(cookie: string | null | undefined, acceptLanguage: string | null | undefined): Locale {
  if (isLocale(cookie)) return cookie;
  return matchAcceptLanguage(acceptLanguage) ?? DEFAULT_LOCALE;
}
