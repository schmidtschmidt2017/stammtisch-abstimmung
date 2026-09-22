/**
 * US-E1/FR-013: Optionen absteigend nach aktueller Stimmenzahl sortieren.
 * Bei Gleichstand bleibt die urspruengliche Reihenfolge erhalten (stabile
 * Sortierung), damit das Ranking bei jedem Laden deterministisch ist.
 */
export function sortByVoteCountDescending<T extends { voteCount: number }>(
  options: T[],
): T[] {
  return [...options].sort((a, b) => b.voteCount - a.voteCount);
}
