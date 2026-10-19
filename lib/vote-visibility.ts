/**
 * Geheime oder offene Abstimmung (specs/016-geheim-offen). Rein, ohne
 * Datenbank: Standard, Umstellbarkeit, Namen je Vorschlag und der Filter
 * gegen fremde Vorschlags-IDs.
 */

export type VoteVisibility = "secret" | "open";

/** FR-001: neue Abstimmungen sind offen, geheim muss man waehlen. */
export const DEFAULT_VOTE_VISIBILITY: VoteVisibility = "open";

/** Formularwert -> Einstellung; fehlend oder unbekannt = Standard (offen). */
export function parseVoteVisibility(value: unknown): VoteVisibility {
  return value === "secret" ? "secret" : value === "open" ? "open" : DEFAULT_VOTE_VISIBILITY;
}

/** Datenbankwert -> Einstellung; alles Unbekannte gilt als geheim (nichts zu viel zeigen). */
export function readVoteVisibility(value: unknown): VoteVisibility {
  return value === "open" ? "open" : "secret";
}

/** FR-005: nur solange es in der Abstimmung noch keine Stimme gibt. */
export function canChangeVoteVisibility(totalVotes: number): boolean {
  return totalVotes === 0;
}

/**
 * FR-002/FR-003: Namen der Abstimmenden je Vorschlag, gefiltert und
 * alphabetisch. Bei geheimen Abstimmungen leer - die Namen verlassen den
 * Server dann nicht.
 */
export function votersByOption(
  votes: { option_id: string; display_name: string }[],
  visibility: VoteVisibility,
  censor: (text: string) => string,
): Map<string, string[]> {
  const result = new Map<string, string[]>();
  if (visibility !== "open") {
    return result;
  }
  for (const vote of votes) {
    const list = result.get(vote.option_id) ?? [];
    list.push(censor(vote.display_name));
    result.set(vote.option_id, list);
  }
  for (const list of result.values()) {
    list.sort((a, b) => a.localeCompare(b, "de", { sensitivity: "base" }));
  }
  return result;
}

/** FR-007: nur IDs von Vorschlaegen dieser Abstimmung, ohne Doppelte. */
export function onlyOwnOptionIds(checked: Iterable<string>, ownOptionIds: string[]): string[] {
  const own = new Set(ownOptionIds);
  return [...new Set(checked)].filter((id) => own.has(id));
}

/** FR-004: Hinweise fuer alle Teilnehmenden. */
export const VOTE_VISIBILITY_NOTICE: Record<VoteVisibility, string> = {
  open: "Offene Abstimmung: Alle sehen, wer wofür gestimmt hat.",
  secret: "Geheime Abstimmung: Angezeigt wird nur die Anzahl der Stimmen.",
};
