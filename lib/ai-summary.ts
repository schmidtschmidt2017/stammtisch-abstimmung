/**
 * KI-Zusammenfassung ueber n8n (specs/013-ki-zusammenfassung). Rein: baut
 * die Anfrage an den n8n-Webhook und prueft dessen Antwort - ohne Netzwerk,
 * darum einzeln testbar. Der Aufruf steht in
 * app/poll/[token]/ai-summary-actions.ts.
 */

import { RATE_LIMIT_MESSAGES } from "@/lib/limits";

/** Was n8n von einem Vorschlag braucht - bewusst ohne interne Kennungen. */
export interface SummarySourceOption {
  text: string;
  createdByName: string;
  voteCount: number;
  arguments: { side: "pro" | "contra"; text: string; createdByName: string; agreementCount: number }[];
}

export interface SummaryArgument {
  text: string;
  author: string;
  agrees: number;
}

/** Request-Body an den n8n-Webhook (FR-002). */
export interface SummaryRequest {
  poll: { title: string; ended: boolean; totalVotes: number };
  options: { text: string; author: string; votes: number; contra: SummaryArgument[]; pro: SummaryArgument[] }[];
}

export function buildSummaryRequest(input: {
  title: string;
  ended: boolean;
  options: readonly SummarySourceOption[];
}): SummaryRequest {
  const side = (option: SummarySourceOption, wanted: "pro" | "contra") =>
    option.arguments
      .filter((argument) => argument.side === wanted)
      .map((argument) => ({ text: argument.text, author: argument.createdByName, agrees: argument.agreementCount }));

  return {
    poll: {
      title: input.title,
      ended: input.ended,
      totalVotes: input.options.reduce((sum, option) => sum + option.voteCount, 0),
    },
    options: input.options.map((option) => ({
      text: option.text,
      author: option.createdByName,
      votes: option.voteCount,
      contra: side(option, "contra"),
      pro: side(option, "pro"),
    })),
  };
}

/** Einordnung der KI in n8n (Switch), "unknown" = nicht einzuordnen. */
export const SUMMARY_CATEGORIES = ["clear_favorite", "close_race", "controversial", "low_participation", "unknown"] as const;
export type SummaryCategory = (typeof SUMMARY_CATEGORIES)[number];

export const SUMMARY_CATEGORY_LABELS: Record<SummaryCategory, string> = {
  clear_favorite: "Klarer Favorit",
  close_race: "Knappes Rennen",
  controversial: "Umstritten",
  low_participation: "Noch wenig Beteiligung",
  unknown: "Zusammenfassung",
};

export const MAX_SUMMARY_LENGTH = 3000;

export interface AiSummary {
  category: SummaryCategory;
  summary: string;
}

/** Antwort von n8n pruefen: nur ein nicht-leerer Text wird angezeigt. */
export function parseSummaryResponse(body: unknown): AiSummary | null {
  if (!body || typeof body !== "object") return null;
  const { category, summary } = body as { category?: unknown; summary?: unknown };
  if (typeof summary !== "string" || !summary.trim()) return null;
  return {
    category: SUMMARY_CATEGORIES.includes(category as SummaryCategory) ? (category as SummaryCategory) : "unknown",
    summary: summary.trim().slice(0, MAX_SUMMARY_LENGTH),
  };
}

export type AiSummaryError =
  | "NOT_FOUND"
  | "RATE_LIMITED"
  | "POLL_LIMIT"
  | "UNAVAILABLE"
  // 014: nur fuer den Organisator selbst (FR-032).
  | "AI_KEY_INVALID"
  | "AI_KEY_NO_QUOTA"
  | "AI_KEY_MODEL_MISSING";

export const AI_SUMMARY_MESSAGES: Record<AiSummaryError, string> = {
  NOT_FOUND: "Diese Abstimmung gibt es nicht mehr.",
  RATE_LIMITED: RATE_LIMIT_MESSAGES.ai_summary,
  POLL_LIMIT: RATE_LIMIT_MESSAGES.ai_summary_poll,
  UNAVAILABLE: "Die KI-Zusammenfassung ist gerade nicht verfügbar. Bitte versuche es später noch einmal.",
  AI_KEY_INVALID: "Dein OpenAI-Schlüssel wurde abgelehnt – bitte ersetze ihn im Organisator-Bereich.",
  AI_KEY_NO_QUOTA:
    "Dein OpenAI-Guthaben oder Ausgabenlimit ist erschöpft. Lade es auf und klicke danach im Organisator-Bereich auf „Testen“.",
  AI_KEY_MODEL_MISSING: "Das benötigte KI-Modell ist für dein OpenAI-Konto nicht freigeschaltet.",
};

/** 014/FR-008: ohne Anbieter - die Seite verraet nicht, wer geantwortet hat. */
export const AI_SUMMARY_DISCLAIMER = "Von einer KI erstellt – kann Fehler enthalten. Nur für dich sichtbar.";
export const AI_SUMMARY_WAIT_HINT =
  "Die KI liest alle Vorschläge und Argumente – das dauert meist etwa 10 Sekunden, manchmal bis zu einer Minute.";
