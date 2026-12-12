/**
 * Angaben fuer Impressum, Datenschutzerklaerung und Datenschutz-Hinweise
 * (specs/003-rechtliches). Eine Quelle, damit die Seiten nicht
 * auseinanderlaufen (FR-005).
 */

export const OPERATOR = {
  name: "Jürgen Schmidt",
  street: "Eberlestr. 3",
  postalCodeCity: "86157 Augsburg",
  email: "schmidt@schmidtschmidt.de",
} as const;

/** Abstimmungen werden so viele Monate nach Erstellung geloescht (FR-017). */
export const RETENTION_MONTHS = 6;

/** Laufzeit der Cookies display_name_<Token> / client_id_<Token>. */
export const COOKIE_MAX_AGE_LABEL = "1 Jahr";

export const SUPERVISORY_AUTHORITY = {
  name: "Bayerisches Landesamt für Datenschutzaufsicht (BayLDA)",
  street: "Promenade 18",
  postalCodeCity: "91522 Ansbach",
  url: "https://www.lda.bayern.de",
} as const;

export const LEGAL_STAND = "Dezember 2026";


/** 018: derselbe Stand fuer die Uebersetzungen, im Format der jeweiligen Sprache. */
export function legalStandFor(intlLocale: string): string {
  return new Intl.DateTimeFormat(intlLocale, { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(2026, 11, 1)),
  );
}

/** 018: Laufzeit der Cookies in den Uebersetzungen der Datenschutzerklaerung. */
export const COOKIE_MAX_AGE_LABELS = { de: COOKIE_MAX_AGE_LABEL, en: "1 year", es: "1 año", fr: "1 an" } as const;
