/**
 * Zusammenfassung einer Abstimmung (specs/009-teilen-moderation, FR-001/
 * FR-002). Rein: Rangfolge mit gleichen Plaetzen bei Gleichstand und der
 * Text zum Teilen. Bewusst ohne "Gewinner".
 */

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

export const votesLabel = (n: number) => `${n} ${n === 1 ? "Stimme" : "Stimmen"}`;

export function buildSummaryText(input: {
  title: string;
  options: readonly SummaryOption[];
  url: string;
  ended: boolean;
  /** Ende (bei beendet) bzw. Stand (Zwischenstand). */
  at: Date;
}): string {
  const head = input.ended
    ? `Ergebnis: ${input.title}\nBeendet am ${formatBerlin(input.at)}`
    : `Zwischenstand: ${input.title}\nStand ${formatBerlin(input.at)}`;
  const lines = rankOptions(input.options).map(
    (option) => `${option.rank}. ${option.text} – ${votesLabel(option.voteCount)}`,
  );
  return [head, "", ...(lines.length ? lines : ["Keine Vorschläge."]), "", input.url].join("\n");
}

export function whatsappUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
