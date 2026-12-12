/**
 * Endzeitpunkt einer Abstimmung (specs/006-abstimmung-beenden). Reine Logik:
 * Umrechnung deutsche Wandzeit <-> UTC ohne Bibliothek, Formatierung,
 * Validierung. Nutzbar auf Server und Client.
 */

import { INTL_LOCALE, type Locale } from "@/lib/i18n/config";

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

const FORMAT_OPTIONS: Intl.DateTimeFormatOptions = {
  timeZone: TIME_ZONE,
  weekday: "short",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
};

const formatters = new Map<string, Intl.DateTimeFormat>();

function displayFormatter(locale: Locale, withSeconds: boolean): Intl.DateTimeFormat {
  const key = `${locale}|${withSeconds}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(
      INTL_LOCALE[locale],
      withSeconds ? { ...FORMAT_OPTIONS, second: "2-digit" } : FORMAT_OPTIONS,
    );
    formatters.set(key, formatter);
  }
  return formatter;
}

/**
 * Zeitpunkt in deutscher Zeit, im Format der Sprache (018/FR-006):
 * de "Di., 29.09.2026, 19:30 Uhr", en "Tue, 29/09/2026, 19:30".
 */
export function formatBerlin(date: Date, withSeconds = false, locale: Locale = "de"): string {
  const text = displayFormatter(locale, withSeconds).format(date);
  return locale === "de" ? `${text} Uhr` : text;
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

/* Fehlertexte: lib/i18n/messages (pollEnd). */
