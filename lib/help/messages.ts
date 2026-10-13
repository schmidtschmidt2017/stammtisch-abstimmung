import { POLL_NOT_FOUND_MESSAGE } from "@/lib/access-rules";
import { AI_SUMMARY_MESSAGES } from "@/lib/ai-summary";
import { RATE_LIMIT_MESSAGES } from "@/lib/limits";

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

export const HELP_REFUSAL_TEXT =
  "Dazu steht nichts in der Hilfe der Stammtisch-Abstimmung. Bitte formuliere die Frage anders oder schau ins Impressum bzw. in die Datenschutzerklärung.";
export const HELP_AI_LABEL = "Von einer KI erstellt – kann Fehler enthalten.";
export const HELP_PRIVACY_NOTICE =
  "Deine Frage wird mit deinem OpenAI-Schlüssel an OpenAI übermittelt und kostet dich einen Bruchteil eines Cents. Bitte keine persönlichen Daten eingeben.";
export const HELP_WAIT_TEXT = "Die Hilfe sucht in Handbuch und Datenschutzerklärung …";

export const HELP_MESSAGES: Record<HelpError, string> = {
  FORBIDDEN: "Nur der Organisator kann die Hilfe nutzen.",
  NOT_FOUND: POLL_NOT_FOUND_MESSAGE,
  QUESTION_EMPTY: "Bitte gib zuerst eine Frage ein.",
  QUESTION_TOO_LONG: `Die Frage ist zu lang – höchstens ${HELP_MAX_QUESTION_LENGTH} Zeichen.`,
  RATE_LIMITED: RATE_LIMIT_MESSAGES.help_question,
  NO_KEY: "Hinterlege oben deinen OpenAI-Schlüssel, um die Hilfe zu nutzen.",
  AI_KEY_INVALID: AI_SUMMARY_MESSAGES.AI_KEY_INVALID,
  AI_KEY_NO_QUOTA: AI_SUMMARY_MESSAGES.AI_KEY_NO_QUOTA,
  AI_KEY_MODEL_MISSING: AI_SUMMARY_MESSAGES.AI_KEY_MODEL_MISSING,
  EMBEDDING_MODEL_MISSING:
    "Dein OpenAI-Schlüssel darf das Suchmodell „text-embedding-3-small“ nicht nutzen. Gib es in deinem OpenAI-Projekt frei oder nutze einen anderen Schlüssel.",
  POLL_LIMIT: RATE_LIMIT_MESSAGES.help_question_poll,
  UNAVAILABLE: "Die Hilfe ist gerade nicht verfügbar. Bitte versuche es später noch einmal.",
};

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
