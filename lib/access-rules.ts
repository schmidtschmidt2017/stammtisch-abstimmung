import type { ViewerRole } from "@/lib/organizer";

/**
 * Wer darf was in einer Abstimmung (Refactoring Uebung 16). Rein: nur die
 * Entscheidung, ohne Datenbank und Cookies - darum einzeln testbar. Die
 * Server-Seite dazu steht in lib/poll-access.ts.
 */

/** NOT_FOUND = Abstimmung gibt es nicht, FORBIDDEN = nicht der Organisator. */
export type OrganizerDenial = "NOT_FOUND" | "FORBIDDEN";

export function decideOrganizerAccess(pollExists: boolean, role: ViewerRole | null): OrganizerDenial | null {
  if (!pollExists) return "NOT_FOUND";
  // Auch alte Abstimmungen ohne Organisator ("unrestricted") haben niemanden
  // mit Organisator-Rechten.
  return role === "organizer" ? null : "FORBIDDEN";
}

export type WriteDenial = "POLL_ENDED" | "BLOCKED";

/** Eintragen, abstimmen, Argumente: nicht nach dem Ende, nicht gesperrt. */
export function decideWriteAccess(state: { ended: boolean; blocked: boolean }): WriteDenial | null {
  if (state.ended) return "POLL_ENDED";
  return state.blocked ? "BLOCKED" : null;
}

/** Log-Zeile fuer abgelehnte Organisator-Zugriffe - bewusst ohne Token oder Kennungen. */
export function accessDeniedLogEntry(action: string, reason: OrganizerDenial) {
  return ["[auth] denied", { action, reason }] as const;
}

/** Meldung, wenn die Abstimmung inzwischen geloescht ist. */
export const POLL_NOT_FOUND_MESSAGE = "Diese Abstimmung gibt es nicht mehr.";
