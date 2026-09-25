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
