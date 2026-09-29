/**
 * Endzeitpunkt einer Abstimmung (specs/006-abstimmung-beenden). Reine Logik:
 * Umrechnung deutsche Wandzeit <-> UTC ohne Bibliothek, Formatierung,
 * Validierung. Nutzbar auf Server und Client.
 */

export const TIME_ZONE = "Europe/Berlin";

/** Hoechstens 6 Monate - danach wird die Abstimmung ohnehin geloescht (003). */
const MAX_END_MONTHS = 6;

const INPUT_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

const partsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

/** Wandzeit in Berlin als "UTC-Millisekunden", fuer den Versatz. */
function berlinWallClockMs(date: Date): number {
  const parts: Record<string, number> = {};
  for (const part of partsFormatter.formatToParts(date)) {
    if (part.type !== "literal") {
      parts[part.type] = Number(part.value);
    }
  }
  return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
}

/**
 * "YYYY-MM-DDTHH:mm" (Formularwert von datetime-local, deutsche Zeit) ->
 * Zeitpunkt. Zweimal den Versatz bestimmen deckt die Umstellungstage ab;
 * eine Uhrzeit, die es wegen der Zeitumstellung nicht gibt, landet auf der
 * naechsten gueltigen.
 */
export function berlinLocalToUtc(value: string): Date | null {
  const match = INPUT_PATTERN.exec(value.trim());
  if (!match) {
    return null;
  }
  const [year, month, day, hour, minute] = match.slice(1).map(Number);
  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) {
    return null;
  }
  const wall = Date.UTC(year, month - 1, day, hour, minute);
  const check = new Date(wall);
  if (check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) {
    return null; // z. B. 31.02.
  }

  let guess = wall;
  for (let i = 0; i < 2; i++) {
    const offset = berlinWallClockMs(new Date(guess)) - guess;
    guess = wall - offset;
  }
  return new Date(guess);
}

/** Zeitpunkt -> Vorbelegung fuer datetime-local (deutsche Zeit). */
export function utcToBerlinLocalInput(date: Date): string {
  const wall = new Date(berlinWallClockMs(date));
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${wall.getUTCFullYear()}-${pad(wall.getUTCMonth() + 1)}-${pad(wall.getUTCDate())}T${pad(
    wall.getUTCHours(),
  )}:${pad(wall.getUTCMinutes())}`;
}

const displayFormatter = new Intl.DateTimeFormat("de-DE", {
  timeZone: TIME_ZONE,
  weekday: "short",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const displayWithSecondsFormatter = new Intl.DateTimeFormat("de-DE", {
  timeZone: TIME_ZONE,
  weekday: "short",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

/** z. B. "Di., 29.09.2026, 19:30 Uhr" */
export function formatBerlin(date: Date, withSeconds = false): string {
  const formatter = withSeconds ? displayWithSecondsFormatter : displayFormatter;
  return `${formatter.format(date)} Uhr`;
}

export type EndValidationError = "END_INVALID" | "END_IN_PAST" | "END_TOO_FAR";

/** FR-002: in der Zukunft und hoechstens 6 Monate entfernt. */
export function validateEnd(end: Date | null, now: Date): EndValidationError | null {
  if (!end || Number.isNaN(end.getTime())) {
    return "END_INVALID";
  }
  if (end.getTime() <= now.getTime()) {
    return "END_IN_PAST";
  }
  const limit = new Date(now);
  limit.setUTCMonth(limit.getUTCMonth() + MAX_END_MONTHS);
  if (end.getTime() > limit.getTime()) {
    return "END_TOO_FAR";
  }
  return null;
}

/** Ab dem Endzeitpunkt (>=) gilt die Abstimmung als beendet. */
export function isPollEnded(endsAt: string | Date | null | undefined, now: Date | number): boolean {
  if (!endsAt) {
    return false;
  }
  const end = typeof endsAt === "string" ? Date.parse(endsAt) : endsAt.getTime();
  const current = typeof now === "number" ? now : now.getTime();
  return !Number.isNaN(end) && current >= end;
}

export const POLL_END_MESSAGES = {
  END_INVALID: "Bitte gib ein gültiges Datum mit Uhrzeit ein.",
  END_IN_PAST: "Das Ende muss in der Zukunft liegen.",
  END_TOO_FAR: "Das Ende darf höchstens 6 Monate in der Zukunft liegen.",
  POLL_ENDED: "Diese Abstimmung ist beendet – es kann nichts mehr eingetragen werden.",
  // 009: vom Organisator gesperrt
  BLOCKED: "Du wurdest vom Organisator für diese Abstimmung gesperrt. Du kannst alles ansehen, aber nichts mehr eintragen.",
} as const;
