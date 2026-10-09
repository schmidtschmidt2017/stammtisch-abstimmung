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

export const LEGAL_STAND = "Oktober 2026";

/** 013/014: Hinweis bei der Erhebung des Namens (Namensdialog). */
export const AI_PROVIDER_NOTICE =
  "Für die KI-Zusammenfassung können Vorschläge und Argumente mit deinem Namen an KI-Anbieter (Anthropic über n8n oder OpenAI) geschickt werden.";
