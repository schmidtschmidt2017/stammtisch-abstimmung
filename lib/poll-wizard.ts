/**
 * Abstimmung in Schritten erstellen (specs/017-erstellen-in-schritten).
 * Reine Logik ohne React: Schritte, Pruefung je Schritt, Navigation,
 * Zuordnung der Serverfehler, doppelte Vorschlaege, Schnellwahl fuer das
 * Ende und die Zusammenfassung. Nutzbar auf Server und Client.
 *
 * Die Pruefung hier ist Komfort - createPoll prueft weiterhin alles selbst.
 */

import { defaultSiteTitle, MAX_SITE_TITLE_LENGTH, normalizeSiteTitle, type SiteTitleError } from "@/lib/branding";
import type { Locale } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";
import {
  berlinLocalToUtc,
  formatBerlin,
  utcToBerlinLocalInput,
  validateEnd,
  type EndValidationError,
} from "@/lib/poll-end";
import { isValidTitle } from "@/lib/validation";
import type { VoteVisibility } from "@/lib/vote-visibility";

/** 017/FR-001: die fuenf Schritte in fester Reihenfolge; Namen je Sprache in stepName (018). */
export const WIZARD_STEPS = [
  { id: "topic" },
  { id: "options" },
  { id: "rules" },
  { id: "look" },
  { id: "review" },
] as const;

export type WizardStepId = (typeof WIZARD_STEPS)[number]["id"];

export function stepName(step: WizardStepId, locale: Locale = "de"): string {
  return getMessages(locale).wizard.steps[step];
}

/** Alle Eingaben des Assistenten; die Namen entsprechen den Formularfeldern. */
export interface WizardValues {
  title: string;
  displayName: string;
  options: string[];
  /** Wert von datetime-local in deutscher Zeit, leer = kein Ende. */
  endsAt: string;
  voteVisibility: VoteVisibility;
  siteTitle: string;
}

/** Mindestens so viele Vorschlaege (001/FR-003) und Vorschlagsfelder. */
export const MIN_OPTIONS = 2;

/** Wie createPoll: ohne Namen heissen die Startvorschlaege "Organisator" - in der Sprache des Erstellers (018). */
export function defaultOrganizerName(locale: Locale = "de"): string {
  return getMessages(locale).wizard.defaultOrganizer;
}

export const INITIAL_WIZARD_VALUES: WizardValues = {
  title: "",
  displayName: "",
  options: Array.from({ length: MIN_OPTIONS }, () => ""),
  endsAt: "",
  voteVisibility: "open",
  siteTitle: "",
};

/**
 * Fehler im Assistenten: alle Fehlercodes von createPoll (CreatePollState)
 * plus die doppelten Vorschlaege, die nur der Browser meldet.
 */
export type WizardError =
  | "TITLE_REQUIRED"
  | "OPTIONS_REQUIRED"
  | "OPTIONS_DUPLICATE"
  | EndValidationError
  | SiteTitleError
  | "RATE_LIMITED"
  | "UNKNOWN";

/** Meldung zu einem Fehler im Assistenten, in der gewaehlten Sprache (018). */
export function wizardErrorMessage(error: WizardError, locale: Locale = "de"): string {
  const t = getMessages(locale);
  switch (error) {
    case "OPTIONS_REQUIRED":
      return t.wizard.errors.OPTIONS_REQUIRED(MIN_OPTIONS);
    case "END_INVALID":
    case "END_IN_PAST":
    case "END_TOO_FAR":
      return t.pollEnd[error];
    case "SITE_TITLE_TOO_LONG":
      return t.siteTitle.SITE_TITLE_TOO_LONG(MAX_SITE_TITLE_LENGTH);
    case "RATE_LIMITED":
      return t.rateLimit.poll_create;
    default:
      return t.wizard.errors[error];
  }
}

/** 017/FR-011: In welchem Schritt wird ein Fehler gezeigt? */
const ERROR_STEP: Record<WizardError, WizardStepId> = {
  TITLE_REQUIRED: "topic",
  OPTIONS_REQUIRED: "options",
  OPTIONS_DUPLICATE: "options",
  END_INVALID: "rules",
  END_IN_PAST: "rules",
  END_TOO_FAR: "rules",
  SITE_TITLE_TOO_LONG: "look",
  RATE_LIMITED: "review",
  UNKNOWN: "review",
};

export function stepForError(error: WizardError): WizardStepId {
  return ERROR_STEP[error];
}

export function stepIndex(step: WizardStepId): number {
  return WIZARD_STEPS.findIndex((entry) => entry.id === step);
}

export function nextStep(step: WizardStepId): WizardStepId | null {
  return WIZARD_STEPS[stepIndex(step) + 1]?.id ?? null;
}

export function previousStep(step: WizardStepId): WizardStepId | null {
  const index = stepIndex(step);
  return index > 0 ? WIZARD_STEPS[index - 1].id : null;
}

/** Vergleichswert fuer doppelte Vorschlaege: getrimmt, Leerzeichen zusammengefasst, klein. */
function optionKey(text: string): string {
  return text.trim().replace(/\s+/g, " ").toLocaleLowerCase("de-DE");
}

/** Ausgefuellte Vorschlaege, getrimmt - so wie createPoll sie speichert. */
export function filledOptions(options: readonly string[]): string[] {
  return options.map((text) => text.trim()).filter((text) => text.length > 0);
}

/**
 * 017/FR-007: Positionen der Vorschlaege, die weiter oben schon einmal
 * stehen (leere Felder zaehlen nicht).
 */
export function findDuplicateOptions(options: readonly string[]): number[] {
  const seen = new Set<string>();
  const duplicates: number[] = [];
  options.forEach((text, index) => {
    const key = optionKey(text);
    if (!key) return;
    if (seen.has(key)) duplicates.push(index);
    else seen.add(key);
  });
  return duplicates;
}

export function optionCountLabel(count: number, locale: Locale = "de"): string {
  return getMessages(locale).wizard.options.count(count);
}

/** Einzelne Felder lassen sich entfernen, solange mehr als 2 da sind. */
export function canRemoveOption(options: readonly unknown[]): boolean {
  return options.length > MIN_OPTIONS;
}

export function removeOptionAt<T>(list: readonly T[], index: number): T[] {
  if (!canRemoveOption(list) || index < 0 || index >= list.length) {
    return [...list];
  }
  return list.filter((_, position) => position !== index);
}

/**
 * 017/FR-007: Leere Felder (von oben), die fuer die Mindestzahl noch
 * ausgefuellt werden muessen - sie werden bei "zu wenige Vorschläge" markiert.
 */
export function optionFieldsToFill(options: readonly string[]): number[] {
  const missing = MIN_OPTIONS - filledOptions(options).length;
  if (missing <= 0) return [];
  return options.flatMap((text, index) => (text.trim() ? [] : [index])).slice(0, missing);
}

/**
 * Was nur das Eingabefeld im Browser weiss (017/FR-016): Ein halb
 * ausgefuelltes Ende (z. B. Datum ohne Uhrzeit) hat den Wert "" und
 * `validity.badInput` - ohne diese Angabe hiesse das "kein Ende".
 */
export interface WizardChecks {
  endIncomplete?: boolean;
}

/** 017/FR-005: Fehler eines Schritts oder null, wenn er gueltig ist. */
export function validateStep(
  step: WizardStepId,
  values: WizardValues,
  now: Date,
  checks: WizardChecks = {},
): WizardError | null {
  switch (step) {
    case "topic":
      return isValidTitle(values.title) ? null : "TITLE_REQUIRED";
    case "options":
      if (filledOptions(values.options).length < MIN_OPTIONS) return "OPTIONS_REQUIRED";
      return findDuplicateOptions(values.options).length > 0 ? "OPTIONS_DUPLICATE" : null;
    case "rules": {
      if (checks.endIncomplete) return "END_INVALID";
      const input = values.endsAt.trim();
      if (!input) return null;
      return validateEnd(berlinLocalToUtc(input), now);
    }
    case "look": {
      const result = normalizeSiteTitle(values.siteTitle);
      return "error" in result ? result.error : null;
    }
    case "review":
      return null;
  }
}

/**
 * Erster ungueltiger Schritt (vor `before`, ohne Angabe: alle Schritte)
 * mit seinem Fehler, oder null.
 */
export function firstInvalidStep(
  values: WizardValues,
  now: Date,
  before?: WizardStepId,
  checks: WizardChecks = {},
): { step: WizardStepId; error: WizardError } | null {
  const end = before ? stepIndex(before) : WIZARD_STEPS.length;
  for (const { id } of WIZARD_STEPS.slice(0, end)) {
    const error = validateStep(id, values, now, checks);
    if (error) return { step: id, error };
  }
  return null;
}

/** 017/FR-004: Ein Schritt ist erreichbar, wenn alle Schritte davor gueltig sind. */
export function canGoTo(target: WizardStepId, values: WizardValues, now: Date, checks: WizardChecks = {}): boolean {
  return firstInvalidStep(values, now, target, checks) === null;
}

/**
 * 017/FR-004: Wohin fuehrt ein Klick von `from` nach `target`? Zurueck geht
 * immer; nach vorne landet man beim ersten ungueltigen Schritt davor.
 */
export function navigate(
  from: WizardStepId,
  target: WizardStepId,
  values: WizardValues,
  now: Date,
  checks: WizardChecks = {},
): { step: WizardStepId; error: WizardError | null } {
  if (stepIndex(target) <= stepIndex(from)) {
    return { step: target, error: null };
  }
  const invalid = firstInvalidStep(values, now, target, checks);
  return invalid ? { step: invalid.step, error: invalid.error } : { step: target, error: null };
}

/**
 * 017/FR-003: Ziel und Text des Hauptknopfs unten. Nach "Ändern" auf der
 * Pruefseite fuehrt er direkt zurueck ("Zur Prüfung"); auf "Prüfen" selbst
 * steht dort "Erstellen" (null).
 */
export function forwardAction(
  step: WizardStepId,
  returnToReview: boolean,
  locale: Locale = "de",
): { target: WizardStepId; label: string } | null {
  if (step === "review") return null;
  const t = getMessages(locale).wizard;
  if (returnToReview) return { target: "review", label: t.toReview };
  return { target: nextStep(step) ?? "review", label: t.forward };
}

/** 017/FR-012: Enter in einem Eingabefeld der Schritte 1-4 wirkt wie "Weiter" und schickt nichts ab. */
export function enterGoesForward(step: WizardStepId, inInputField: boolean): boolean {
  return inInputField && step !== "review";
}

export type StepStatus = "current" | "done" | "open";

/** Der spaetere von zwei Schritten. */
export function laterStep(a: WizardStepId, b: WizardStepId): WizardStepId {
  return stepIndex(a) >= stepIndex(b) ? a : b;
}

/**
 * 017/FR-002: Zustand jedes Schritts in der Schrittanzeige (Reihenfolge wie
 * WIZARD_STEPS). Erledigt ist alles vor dem weitesten erreichten Schritt -
 * auch nach einem Sprung zurueck mit "Ändern".
 */
export function stepStatuses(current: WizardStepId, furthest: WizardStepId): StepStatus[] {
  const currentIndex = stepIndex(current);
  const furthestIndex = stepIndex(laterStep(current, furthest));
  return WIZARD_STEPS.map((_, index) => {
    if (index === currentIndex) return "current";
    return index < furthestIndex ? "done" : "open";
  });
}

/** Fortschrittsbalken in Prozent: bis zum weitesten erreichten Schritt. */
export function progressPercent(current: WizardStepId, furthest: WizardStepId): number {
  return Math.round(((stepIndex(laterStep(current, furthest)) + 1) / WIZARD_STEPS.length) * 100);
}

/**
 * 017/FR-015: Jeder Schritt ist ein Eintrag im Browser-Verlauf, damit die
 * Zurueck-Taste bzw. die Zurueck-Geste des Handys zum vorigen Schritt fuehrt.
 * Unter diesem Schluessel steht der Schritt und die Kennung des Formulars.
 */
export const WIZARD_HISTORY_KEY = "pollWizard";

/** Verlaufszustand fuer einen Schritt; andere Angaben (z. B. von Next.js) bleiben erhalten. */
export function withWizardHistory(state: unknown, formId: string, step: WizardStepId): Record<string, unknown> {
  const base = state !== null && typeof state === "object" ? (state as Record<string, unknown>) : {};
  return { ...base, [WIZARD_HISTORY_KEY]: { formId, step } };
}

/** Angaben des Assistenten in einem Verlaufseintrag, sonst null (fremder Eintrag). */
function readWizardEntry(state: unknown): { formId: string; step: WizardStepId } | null {
  if (state === null || typeof state !== "object") return null;
  const entry = (state as Record<string, unknown>)[WIZARD_HISTORY_KEY];
  if (entry === null || typeof entry !== "object") return null;
  const { formId, step } = entry as { formId?: unknown; step?: unknown };
  const known = WIZARD_STEPS.find((candidate) => candidate.id === step)?.id;
  return typeof formId === "string" && known ? { formId, step: known } : null;
}

/**
 * Schritt eines Verlaufseintrags dieses Formulars - oder null bei fremden
 * Eintraegen und solchen von frueher (z. B. vor dem Neuladen der Seite).
 */
export function stepFromHistory(state: unknown, formId: string | null): WizardStepId | null {
  const entry = readWizardEntry(state);
  return entry && formId && entry.formId === formId ? entry.step : null;
}

export type HistoryDirection = "back" | "forward";

/** Richtung einer Bewegung im Verlauf; null, wenn der Browser die Positionen nicht kennt. */
export function historyDirection(previous: number | null, current: number | null): HistoryDirection | null {
  if (previous === null || current === null || previous === current) return null;
  return current < previous ? "back" : "forward";
}

export type HistoryMove =
  | { action: "ignore" }
  | { action: "skip"; direction: HistoryDirection }
  | { action: "show"; step: WizardStepId; error: WizardError | null; relabel: boolean };

/**
 * 017/FR-015: Was die Zurueck-/Vor-Taste des Browsers bewirkt, wenn sie
 * einen Eintrag erreicht.
 * - Fremder Eintrag (andere Seite): nichts, das erledigt Next.js.
 * - Eintrag eines frueheren Formulars (vor dem Neuladen oder vor dem
 *   Erstellen) oder noch einmal derselbe Schritt: in dieselbe Richtung
 *   weitergehen, damit die Taste nicht ins Leere geht - nur, wenn die
 *   Richtung bekannt ist.
 * - Sonst der Schritt des Eintrags; nach vorne gilt die Sperre (FR-004):
 *   dann der erste ungueltige Schritt mit seiner Meldung, und der Eintrag
 *   wird auf diesen Schritt umgeschrieben (relabel).
 */
export function historyMove({
  state,
  formId,
  current,
  direction,
  values,
  now,
  checks = {},
}: {
  state: unknown;
  formId: string;
  current: WizardStepId;
  direction: HistoryDirection | null;
  values: WizardValues;
  now: Date;
  checks?: WizardChecks;
}): HistoryMove {
  const entry = readWizardEntry(state);
  if (!entry) return { action: "ignore" };
  if (entry.formId !== formId || entry.step === current) {
    return direction ? { action: "skip", direction } : { action: "ignore" };
  }
  const result = navigate(current, entry.step, values, now, checks);
  return { action: "show", step: result.step, error: result.error, relabel: result.step !== entry.step };
}

export type EndPresetId = "none" | "tomorrow" | "in3days" | "in1week";

export interface EndPreset {
  id: EndPresetId;
  label: string;
  /** Wert fuer datetime-local in deutscher Zeit, leer = kein Ende. */
  value: string;
}

/** Uhrzeit der Schnellwahl (deutsche Zeit). */
const PRESET_TIME = "20:00";

/** Knoepfe der Schnellwahl; `days` = Tage ab heute (deutscher Kalender), null = kein Ende. */
export const END_PRESET_OPTIONS: readonly { id: EndPresetId; days: number | null }[] = [
  { id: "none", days: null },
  { id: "tomorrow", days: 1 },
  { id: "in3days", days: 3 },
  { id: "in1week", days: 7 },
];

/** Beschriftung eines Schnellwahl-Knopfs in der gewaehlten Sprache (018). */
export function endPresetLabel(id: EndPresetId, locale: Locale = "de"): string {
  const presets = getMessages(locale).wizard.rules.presets;
  return id === "tomorrow" ? presets.tomorrow(PRESET_TIME) : presets[id];
}

/** Kalendertag in Berlin plus `days` Tage als "YYYY-MM-DD". */
function berlinDatePlusDays(now: Date, days: number): string {
  const [year, month, day] = utcToBerlinLocalInput(now).slice(0, 10).split("-").map(Number);
  // Rechnen auf dem Kalender (UTC ohne Zeitumstellung), nicht in 24-h-Schritten.
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

/**
 * 017/FR-008: Schnellwahl fuer das Ende. Die Tage zaehlen nach deutschem
 * Kalender, die Uhrzeit ist immer 20:00 Uhr deutscher Zeit - auch ueber die
 * Zeitumstellung hinweg.
 */
export function endPresets(now: Date, locale: Locale = "de"): EndPreset[] {
  return END_PRESET_OPTIONS.map(({ id, days }) => ({
    id,
    label: endPresetLabel(id, locale),
    value: days === null ? "" : `${berlinDatePlusDays(now, days)}T${PRESET_TIME}`,
  }));
}

/** Ende fuer die Anzeige: "Di., 27.10.2026, 20:00 Uhr", "Kein Ende" oder null bei ungueltiger Eingabe. */
export function describeEnd(endsAt: string, locale: Locale = "de"): string | null {
  const input = endsAt.trim();
  if (!input) return getMessages(locale).wizard.review.noEnd;
  const end = berlinLocalToUtc(input);
  return end ? formatBerlin(end, false, locale) : null;
}

/** 016/FR-001: die beiden Moeglichkeiten, "offen" ist vorausgewaehlt; Texte je Sprache (018). */
export function voteVisibilityChoices(
  locale: Locale = "de",
): readonly { value: VoteVisibility; label: string; description: string }[] {
  const choices = getMessages(locale).wizard.rules.visibility;
  return (["open", "secret"] as const).map((value) => ({ value, ...choices[value] }));
}

export interface WizardSummary {
  title: string;
  displayName: string;
  options: string[];
  end: string;
  visibility: string;
  visibilityDescription: string;
  siteTitle: string;
  siteTitleIsDefault: boolean;
}

/** 017/FR-010: Zusammenfassung fuer den Schritt "Prüfen". */
export function summarizePoll(values: WizardValues, locale: Locale = "de"): WizardSummary {
  const choices = voteVisibilityChoices(locale);
  const choice = choices.find((entry) => entry.value === values.voteVisibility) ?? choices[0];
  const site = normalizeSiteTitle(values.siteTitle);
  const customSiteTitle = "value" in site ? site.value : null;
  return {
    title: values.title.trim(),
    displayName: values.displayName.trim() || defaultOrganizerName(locale),
    options: filledOptions(values.options),
    end: describeEnd(values.endsAt, locale) ?? getMessages(locale).wizard.review.invalidDate,
    visibility: choice.label,
    visibilityDescription: choice.description,
    siteTitle: customSiteTitle ?? defaultSiteTitle(locale),
    siteTitleIsDefault: customSiteTitle === null,
  };
}
