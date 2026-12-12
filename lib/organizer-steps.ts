/*
 * 020: Organisator-Bereich in Schritten (specs/020-verwaltung-in-schritten).
 * Reihenfolge und Navigation; die Inhalte liegen in components/organizer-box.tsx.
 */

export const ORGANIZER_STEPS = ["share", "rules", "look", "moderation", "ai"] as const;
export type OrganizerStepId = (typeof ORGANIZER_STEPS)[number];

export function isOrganizerStep(value: unknown): value is OrganizerStepId {
  return typeof value === "string" && (ORGANIZER_STEPS as readonly string[]).includes(value);
}

export function organizerStepIndex(step: OrganizerStepId): number {
  return ORGANIZER_STEPS.indexOf(step);
}

export function previousOrganizerStep(step: OrganizerStepId): OrganizerStepId | null {
  return ORGANIZER_STEPS[organizerStepIndex(step) - 1] ?? null;
}

export function nextOrganizerStep(step: OrganizerStepId): OrganizerStepId | null {
  return ORGANIZER_STEPS[organizerStepIndex(step) + 1] ?? null;
}

/** Merkt sich den Schritt je Abstimmung fuer diesen Tab (Neuladen, Speichern). */
export function organizerStepStorageKey(pollToken: string): string {
  return `verwaltung-schritt:${pollToken}`;
}

/** Gespeicherter Schritt, sonst der erste. */
export function readOrganizerStep(stored: string | null | undefined): OrganizerStepId {
  return isOrganizerStep(stored) ? stored : ORGANIZER_STEPS[0];
}
