/*
 * 015: Texte und Eingabepruefung der Hilfe (contracts/help-action.md). Rein -
 * das einzige Hilfe-Modul, das auch der Browser laedt (components/help-box.tsx).
 */

export const HELP_MAX_QUESTION_LENGTH = 500;

export type HelpError =
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "QUESTION_EMPTY"
  | "QUESTION_TOO_LONG"
  | "RATE_LIMITED"
  | "NO_KEY"
  | "AI_KEY_INVALID"
  | "AI_KEY_NO_QUOTA"
  | "AI_KEY_MODEL_MISSING"
  | "EMBEDDING_MODEL_MISSING"
  | "POLL_LIMIT"
  | "UNAVAILABLE";

export interface HelpSource {
  doc: "handbuch" | "datenschutz";
  docTitle: string;
  heading: string;
  link: string | null;
}

export type HelpAnswer = { kind: "answered"; text: string; sources: HelpSource[] } | { kind: "refused" };

/* Texte der Hilfe: lib/i18n/messages (help). */

/** Leer bzw. ohne Buchstaben/Ziffern -> QUESTION_EMPTY; ueber 500 Zeichen -> QUESTION_TOO_LONG. */
export function validateHelpQuestion(
  raw: unknown,
): { ok: true; question: string } | { ok: false; error: "QUESTION_EMPTY" | "QUESTION_TOO_LONG" } {
  // Formulare schicken Zeilenumbrueche als CRLF - wie im Zaehler im Browser nur einmal zaehlen.
  const question = typeof raw === "string" ? raw.replace(/\r\n?/g, "\n").trim() : "";
  if (!/[\p{L}\p{N}]/u.test(question)) return { ok: false, error: "QUESTION_EMPTY" };
  if (question.length > HELP_MAX_QUESTION_LENGTH) return { ok: false, error: "QUESTION_TOO_LONG" };
  return { ok: true, question };
}
