/**
 * Limits fuer Mitglieder (specs/004-organisator-limits, FR-009/FR-011).
 * Reine Logik ohne Server- oder Browser-Abhaengigkeiten.
 */

import type { ArgumentSide, ArgumentView } from "@/lib/arguments";

export const MAX_OPTIONS_PER_MEMBER = 8;
export const MAX_ARGUMENTS_PER_SIDE_PER_MEMBER = 10;

const SIDE_LABEL: Record<ArgumentSide, string> = { pro: "Pro", contra: "Contra" };

/** Wie viele eigene Vorschlaege darf ein Mitglied noch machen? */
export function remainingOptions(ownOptionCount: number): number {
  return Math.max(0, MAX_OPTIONS_PER_MEMBER - ownOptionCount);
}

/** Wie viele eigene Argumente je Seite darf ein Mitglied hier noch schreiben? */
export function remainingArguments(
  items: readonly Pick<ArgumentView, "side" | "isMine">[],
): Record<ArgumentSide, number> {
  let pro = 0;
  let contra = 0;
  for (const item of items) {
    if (!item.isMine) continue;
    if (item.side === "pro") pro += 1;
    else contra += 1;
  }
  return {
    contra: Math.max(0, MAX_ARGUMENTS_PER_SIDE_PER_MEMBER - contra),
    pro: Math.max(0, MAX_ARGUMENTS_PER_SIDE_PER_MEMBER - pro),
  };
}

export const LIMIT_MESSAGES = {
  optionsRemaining: (remaining: number) =>
    `Du kannst noch ${remaining} von ${MAX_OPTIONS_PER_MEMBER} Vorschlägen machen.`,
  optionsExhausted: `Du hast alle ${MAX_OPTIONS_PER_MEMBER} Vorschläge gemacht.`,
  optionLimitReached: `Du hast bereits ${MAX_OPTIONS_PER_MEMBER} Vorschläge gemacht – mehr sind nicht möglich.`,
  argumentsRemaining: ({ contra, pro }: Record<ArgumentSide, number>) =>
    `Du kannst hier noch ${contra} Contra- und ${pro} Pro-Argumente schreiben.`,
  argumentsExhausted: `Du hast hier alle ${MAX_ARGUMENTS_PER_SIDE_PER_MEMBER} Contra- und ${MAX_ARGUMENTS_PER_SIDE_PER_MEMBER} Pro-Argumente geschrieben.`,
  argumentLimitReached: (side: ArgumentSide) =>
    `Du hast hier bereits ${MAX_ARGUMENTS_PER_SIDE_PER_MEMBER} ${SIDE_LABEL[side]}-Argumente geschrieben – mehr sind nicht möglich.`,
} as const;

/**
 * 005: Bremse je IP-Adresse (specs/005-missbrauchsschutz, FR-005/FR-006).
 * Nur fuer lokale Browser-Tests per Umgebungsvariable hochsetzbar
 * (RATE_LIMIT_POLLS_PER_HOUR, RATE_LIMIT_WRITE_PER_MINUTE); in Vercel nicht
 * gesetzt.
 */
export type RateLimitBucket = "poll_create" | "write" | "ai_summary" | "help_question";

function limitFromEnv(value: string | undefined, fallback: number): number {
  const override = Number(value);
  return Number.isInteger(override) && override > 0 ? override : fallback;
}

export const RATE_LIMITS: Record<RateLimitBucket, { limit: number; windowSeconds: number }> = {
  poll_create: {
    limit: limitFromEnv(process.env.RATE_LIMIT_POLLS_PER_HOUR, 5),
    windowSeconds: 3600,
  },
  write: {
    limit: limitFromEnv(process.env.RATE_LIMIT_WRITE_PER_MINUTE, 30),
    windowSeconds: 60,
  },
  // 013: KI-Zusammenfassungen kosten pro Aufruf - hoechstens 3 je 10 Minuten.
  ai_summary: { limit: 3, windowSeconds: 600 },
  // 015: Hilfe-Fragen je IP (fail-open wie ai_summary); die Kosten deckelt help_question_poll.
  help_question: { limit: 5, windowSeconds: 600 },
};

export const RATE_LIMIT_MESSAGES = {
  poll_create:
    "Du hast in der letzten Stunde schon 5 Abstimmungen erstellt. Bitte versuche es später noch einmal.",
  write: "Zu viele Aktionen in kurzer Zeit. Bitte warte einen Moment und versuche es erneut.",
  ai_summary: "Du hast gerade schon mehrere Zusammenfassungen geholt. Bitte warte ein paar Minuten.",
  ai_summary_poll:
    "Für diese Abstimmung ist die Zahl der KI-Zusammenfassungen für heute erreicht. Bitte versuche es in einigen Stunden noch einmal.",
  ai_key_check: "Zu viele Prüfungen in kurzer Zeit. Bitte versuche es später noch einmal.",
  help_question: "Du hast gerade schon mehrere Fragen gestellt. Bitte warte ein paar Minuten.",
  help_question_poll:
    "Für diese Abstimmung ist die Zahl der Hilfe-Fragen für heute erreicht. Bitte versuche es in einigen Stunden noch einmal.",
} as const;

/**
 * 014: Override der Tagesgrenze nur fuer lokale Tests - nie in Production und
 * nie hoeher als 20, damit der Kostenschutz des Organisators nicht
 * versehentlich aufgehoben wird.
 */
export function strictLimitFromEnv(value: string | undefined, nodeEnv: string | undefined): number {
  if (nodeEnv === "production") return 20;
  return Math.min(limitFromEnv(value, 20), 20);
}

/**
 * 014: Strenge Bremsen fuer den OpenAI-Fallback - fail-closed
 * (lib/rate-limit.ts consumeStrictRateLimit). Beide 24-h-Buckets haelt
 * private.purge_rate_limit_hits() 24 Stunden lang (Migration 0018).
 */
export const STRICT_RATE_LIMITS = {
  ai_summary_poll: {
    bucket: "ai_summary_poll",
    limit: strictLimitFromEnv(process.env.RATE_LIMIT_AI_SUMMARY_POLL_PER_DAY, process.env.NODE_ENV),
    windowSeconds: 86400,
  },
  // Eigener Bucket: IP-Fingerabdruecke faellt unter die 1-Stunden-Loeschung (005/FR-012).
  ai_key_check_ip: { bucket: "ai_key_check_ip", limit: 5, windowSeconds: 3600 },
  ai_key_check_poll: { bucket: "ai_key_check", limit: 5, windowSeconds: 86400 },
  // 015/FR-028: Hilfe-Fragen je Abstimmung, fest 20 in 24 h (gleitend).
  help_question_poll: { bucket: "help_question_poll", limit: 20, windowSeconds: 86400 },
} as const;
export type StrictRateLimit = keyof typeof STRICT_RATE_LIMITS;
