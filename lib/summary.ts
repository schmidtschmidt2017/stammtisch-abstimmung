/**
 * Zusammenfassung einer Abstimmung (specs/009-teilen-moderation, FR-001/
 * FR-002). Rein: Rangfolge mit gleichen Plaetzen bei Gleichstand und der
 * Text zum Teilen. Bewusst ohne "Gewinner".
 */

import type { Locale } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";
import { formatBerlin } from "@/lib/poll-end";

export interface SummaryOption {
  text: string;
  voteCount: number;
}

export interface RankedOption extends SummaryOption {
  rank: number;
}

/** Absteigend nach Stimmen; Gleichstand = gleicher Platz ("1., 1., 3."). */
export function rankOptions(options: readonly SummaryOption[]): RankedOption[] {
  const sorted = [...options].sort((a, b) => b.voteCount - a.voteCount);
  return sorted.map((option, index) => {
    const firstEqual = sorted.findIndex((other) => other.voteCount === option.voteCount);
    return { ...option, rank: (firstEqual === -1 ? index : firstEqual) + 1 };
  });
}

export function buildSummaryText(input: {
  title: string;
  options: readonly SummaryOption[];
  url: string;
  ended: boolean;
  /** Ende (bei beendet) bzw. Stand (Zwischenstand). */
  at: Date;
  /** 018/FR-007: Sprache des Organisators, der den Text teilt. */
  locale?: Locale;
}): string {
  const locale = input.locale ?? "de";
  const t = getMessages(locale);
  const date = formatBerlin(input.at, false, locale);
  const head = input.ended
    ? `${t.share.resultHead(input.title)}\n${t.share.endedAt(date)}`
    : `${t.share.interimHead(input.title)}\n${t.share.asOf(date)}`;
  const lines = rankOptions(input.options).map(
    (option) => `${option.rank}. ${option.text} – ${t.common.votes(option.voteCount)}`,
  );
  return [head, "", ...(lines.length ? lines : [t.common.noOptions]), "", input.url].join("\n");
}

export function whatsappUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
