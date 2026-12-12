"use client";

import type { ReactNode, Ref } from "react";
import { Check, Pencil, Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PrivacyLink } from "@/components/privacy-link";
import { useLocale, useMessages } from "@/components/i18n-provider";
import { MAX_SITE_TITLE_LENGTH } from "@/lib/branding";
import { rich } from "@/lib/i18n/rich";
import { RETENTION_MONTHS } from "@/lib/legal";
import {
  canRemoveOption,
  describeEnd,
  END_PRESET_OPTIONS,
  endPresetLabel,
  filledOptions,
  findDuplicateOptions,
  MIN_OPTIONS,
  optionCountLabel,
  optionFieldsToFill,
  progressPercent,
  stepIndex,
  stepStatuses,
  stepName,
  summarizePoll,
  voteVisibilityChoices,
  wizardErrorMessage,
  WIZARD_STEPS,
  type EndPresetId,
  type WizardError,
  type WizardStepId,
  type WizardValues,
} from "@/lib/poll-wizard";
import { MAX_DISPLAY_NAME_LENGTH } from "@/lib/validation";
import type { VoteVisibility } from "@/lib/vote-visibility";
import { cn } from "@/lib/utils";

/*
 * Bausteine des Erstell-Assistenten (specs/017-erstellen-in-schritten):
 * Schrittanzeige und die fuenf Schritte. Zustand und Navigation liegen in
 * components/poll-form.tsx, die Regeln in lib/poll-wizard.ts.
 */

const STEP_COUNT = WIZARD_STEPS.length;

/** Ueberschrift eines Schritts - bekommt beim Schrittwechsel den Fokus (017/FR-013). */
export function wizardHeadingId(step: WizardStepId): string {
  return `wizard-heading-${step}`;
}

export function optionFieldId(key: number): string {
  return `option-${key}`;
}

function errorId(step: WizardStepId): string {
  return `wizard-error-${step}`;
}

/**
 * 017/FR-002: nummerierte, klickbare Schritte; auf dem Handy nur Nummern.
 * Erledigt (Haken) ist alles vor dem weitesten erreichten Schritt.
 */
export function WizardProgress({
  current,
  furthest,
  onSelect,
  disabled,
}: {
  current: WizardStepId;
  furthest: WizardStepId;
  onSelect: (step: WizardStepId) => void;
  disabled?: boolean;
}) {
  const currentIndex = stepIndex(current);
  const statuses = stepStatuses(current, furthest);
  const locale = useLocale();
  const t = useMessages().wizard;

  return (
    <nav aria-label={t.progressLabel}>
      <ol className="flex items-start gap-1">
        {WIZARD_STEPS.map((step, index) => {
          const isCurrent = statuses[index] === "current";
          const isDone = statuses[index] === "done";
          return (
            <li key={step.id} className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => onSelect(step.id)}
                disabled={disabled}
                aria-current={isCurrent ? "step" : undefined}
                className="group flex w-full flex-col items-center gap-1 rounded-md py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong disabled:opacity-60"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-8 items-center justify-center rounded-full text-sm font-bold ring-1 transition",
                    isCurrent && "bg-accent text-on-accent ring-accent",
                    isDone && "bg-soft text-accent-strong ring-accent group-hover:bg-paper",
                    !isCurrent && !isDone && "bg-paper text-inkmute ring-rule group-hover:ring-accent",
                  )}
                >
                  {isDone ? <Check className="size-4" strokeWidth={3} /> : index + 1}
                </span>
                <span
                  className={cn(
                    "sr-only text-xs sm:not-sr-only sm:max-w-full sm:truncate",
                    isCurrent ? "font-bold text-ink" : "text-inkmute group-hover:text-ink",
                  )}
                >
                  <span className="sr-only">{t.stepNumber(index + 1)}</span>
                  {stepName(step.id, locale)}
                  {isDone && <span className="sr-only">{t.stepDone}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-xs text-inkmute">
        {t.stepOf(currentIndex + 1, STEP_COUNT)}
        <span className="sm:hidden">
          : <b className="text-ink">{stepName(current, locale)}</b>
        </span>
      </p>
      <div aria-hidden="true" className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-rule">
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-300"
          style={{ width: `${progressPercent(current, furthest)}%` }}
        />
      </div>
    </nav>
  );
}

/**
 * Rahmen eines Schritts. Inaktive Schritte bleiben mit `hidden` im DOM -
 * so bleiben die Eingaben erhalten und landen alle im FormData (017/FR-006).
 * Kein display-Utility auf der section, sonst greift `hidden` nicht.
 * Bei einem Fehler verweist die Ueberschrift auf die Meldung: Springt der
 * Fokus wegen eines Fehlers hierher, liest der Screenreader sie mit vor.
 */
function StepSection({
  id,
  active,
  error,
  description,
  children,
}: {
  id: WizardStepId;
  active: boolean;
  error: WizardError | null;
  description: ReactNode;
  children: ReactNode;
}) {
  const index = stepIndex(id);
  const locale = useLocale();
  const t = useMessages().wizard;
  return (
    <section hidden={!active} aria-labelledby={wizardHeadingId(id)} className="space-y-4">
      <div>
        <h2
          id={wizardHeadingId(id)}
          tabIndex={-1}
          aria-describedby={error ? errorId(id) : undefined}
          className="text-lg font-bold text-ink focus:outline-none"
        >
          <span className="sr-only">{t.stepOf(index + 1, STEP_COUNT)}: </span>
          {stepName(id, locale)}
        </h2>
        <p className="mt-0.5 text-sm text-inkmute">{description}</p>
      </div>
      {children}
    </section>
  );
}

function StepError({ step, error }: { step: WizardStepId; error: WizardError | null }) {
  const locale = useLocale();
  if (!error) return null;
  return (
    <p id={errorId(step)} role="alert" className="text-sm font-medium text-red-600">
      {wizardErrorMessage(error, locale)}
    </p>
  );
}

interface StepProps {
  active: boolean;
  values: WizardValues;
  error: WizardError | null;
}

/** Schritt 1: Titel (Pflicht) und Name des Organisators (optional). */
export function TopicStep({
  active,
  values,
  error,
  onChange,
}: StepProps & { onChange: (patch: Partial<WizardValues>) => void }) {
  const t = useMessages().wizard.topic;
  return (
    <StepSection id="topic" active={active} error={error} description={t.description}>
      <div className="space-y-1.5">
        <Label htmlFor="title">{t.titleLabel}</Label>
        <Input
          id="title"
          name="title"
          value={values.title}
          onChange={(event) => onChange({ title: event.target.value })}
          placeholder={t.titlePlaceholder}
          maxLength={120}
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId("topic") : "title-hint"}
        />
        {/* Die Meldung steht direkt am Titel, nicht unter dem Namen. */}
        {error ? (
          <StepError step="topic" error={error} />
        ) : (
          <p id="title-hint" className="text-xs text-inkmute">
            {t.titleHint}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="displayName">{t.nameLabel}</Label>
        <Input
          id="displayName"
          name="displayName"
          value={values.displayName}
          onChange={(event) => onChange({ displayName: event.target.value })}
          placeholder={t.namePlaceholder}
          maxLength={MAX_DISPLAY_NAME_LENGTH}
          autoComplete="nickname"
          aria-describedby="displayName-hint"
        />
        <p id="displayName-hint" className="text-xs text-inkmute">
          {t.nameHint}
        </p>
      </div>
    </StepSection>
  );
}

/** Schritt 2: Startvorschlaege - hinzufuegen, entfernen, doppelte markieren (017/FR-007). */
export function OptionsStep({
  active,
  values,
  error,
  optionKeys,
  onOptionChange,
  onAdd,
  onRemove,
}: StepProps & {
  optionKeys: number[];
  onOptionChange: (index: number, text: string) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
}) {
  const duplicates = new Set(findDuplicateOptions(values.options));
  // Bei "zu wenige Vorschläge" die leeren Felder markieren, die noch fehlen.
  const toFill = new Set(error === "OPTIONS_REQUIRED" ? optionFieldsToFill(values.options) : []);
  const count = filledOptions(values.options).length;
  const removable = canRemoveOption(values.options);
  const locale = useLocale();
  const t = useMessages().wizard.options;

  return (
    <StepSection id="options" active={active} error={error} description={t.description}>
      <fieldset className="space-y-2">
        <legend className="mb-1.5 text-sm font-medium leading-none text-ink">{t.legend}</legend>
        <ul className="space-y-2">
          {values.options.map((text, index) => {
            const key = optionKeys[index];
            const isDuplicate = duplicates.has(index);
            const isInvalid = isDuplicate || toFill.has(index);
            const hintId = `${optionFieldId(key)}-hint`;
            const describedBy = [isDuplicate && hintId, isInvalid && error && errorId("options")]
              .filter(Boolean)
              .join(" ");
            return (
              <li key={key}>
                <div className="flex items-center gap-1">
                  <Input
                    id={optionFieldId(key)}
                    name="options"
                    value={text}
                    onChange={(event) => onOptionChange(index, event.target.value)}
                    placeholder={t.option(index + 1)}
                    aria-label={t.option(index + 1)}
                    aria-invalid={isInvalid ? true : undefined}
                    aria-describedby={describedBy || undefined}
                    className="min-w-0 flex-1"
                  />
                  {removable && (
                    <button
                      type="button"
                      onClick={() => onRemove(index)}
                      aria-label={t.removeOption(index + 1)}
                      className="flex size-10 shrink-0 items-center justify-center rounded-md text-inkmute transition hover:bg-soft hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
                    >
                      <X className="size-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
                {isDuplicate && (
                  <p id={hintId} className="mt-1 text-xs font-medium text-red-600">
                    {t.duplicate}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </fieldset>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onAdd}
          className="-mx-2 inline-flex min-h-10 items-center gap-1 rounded-md px-2 text-sm font-medium text-accent-strong hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
        >
          <Plus className="size-4" aria-hidden="true" />
          {t.add}
        </button>
        <p className="text-xs text-inkmute" aria-live="polite">
          {optionCountLabel(count, locale)}
          {count < MIN_OPTIONS && t.minNeeded(MIN_OPTIONS)}
        </p>
      </div>

      <StepError step="options" error={error} />
    </StepSection>
  );
}

/** Schritt 3: Ende mit Schnellwahl (017/FR-008, FR-016) und offen/geheim (016/FR-001). */
export function RulesStep({
  active,
  values,
  error,
  activePreset,
  endIncomplete,
  endsAtRef,
  onEndsAtChange,
  onEndsAtCheck,
  onPreset,
  onVisibilityChange,
}: StepProps & {
  activePreset: EndPresetId | null;
  /** Datum ohne Uhrzeit o. Ae.: Wert "", aber nicht "kein Ende" (017/FR-016). */
  endIncomplete: boolean;
  endsAtRef: Ref<HTMLInputElement>;
  onEndsAtChange: (value: string, incomplete: boolean) => void;
  onEndsAtCheck: (incomplete: boolean) => void;
  onPreset: (preset: EndPresetId) => void;
  onVisibilityChange: (value: VoteVisibility) => void;
}) {
  const locale = useLocale();
  const t = useMessages().wizard.rules;
  const end = describeEnd(values.endsAt, locale);
  const endIsSet = values.endsAt.trim() !== "";

  return (
    <StepSection id="rules" active={active} error={error} description={t.description}>
      <div className="space-y-2">
        <Label htmlFor="endsAt">{t.endLabel}</Label>
        <div role="group" aria-label={t.presetsLabel} className="flex flex-wrap gap-2">
          {END_PRESET_OPTIONS.map((preset) => {
            const pressed = activePreset === preset.id;
            return (
              <Button
                key={preset.id}
                type="button"
                size="sm"
                variant={pressed ? "default" : "outline"}
                aria-pressed={pressed}
                onClick={() => onPreset(preset.id)}
                className="min-h-10 shadow-none"
              >
                {endPresetLabel(preset.id, locale)}
              </Button>
            );
          })}
        </div>
        {/* Halb ausgefuellt feuert kein onChange - darum auch beim Tippen und Verlassen pruefen. */}
        <Input
          ref={endsAtRef}
          id="endsAt"
          name="endsAt"
          type="datetime-local"
          value={values.endsAt}
          onChange={(event) => onEndsAtChange(event.target.value, event.target.validity.badInput)}
          onKeyUp={(event) => onEndsAtCheck(event.currentTarget.validity.badInput)}
          onBlur={(event) => onEndsAtCheck(event.currentTarget.validity.badInput)}
          className="min-w-0"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${errorId("rules")} endsAt-hint` : "endsAt-hint"}
        />
        <StepError step="rules" error={error} />
        <p className="text-sm text-ink" aria-live="polite">
          {endIncomplete ? (
            !error && t.endIncomplete
          ) : endIsSet ? (
            end && rich(t.endsOn, { end: <b>{end}</b> })
          ) : (
            t.noEnd
          )}
        </p>
        <p id="endsAt-hint" className="text-xs text-inkmute">
          {t.endHint}
        </p>
      </div>

      {/* 016/FR-001: offen ist vorausgewaehlt */}
      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-medium text-ink">{t.visibilityLegend}</legend>
        {voteVisibilityChoices(locale).map((choice) => {
          const checked = values.voteVisibility === choice.value;
          return (
            <label
              key={choice.value}
              className={cn(
                "flex cursor-pointer items-start gap-2 rounded-md p-3 text-sm text-ink ring-1 transition",
                checked ? "bg-soft ring-accent" : "bg-paper ring-rule hover:bg-soft",
              )}
            >
              <input
                type="radio"
                name="voteVisibility"
                value={choice.value}
                checked={checked}
                onChange={() => onVisibilityChange(choice.value)}
                className="mt-1 accent-accent"
              />
              <span>
                <b>{choice.label}</b> – {choice.description}
              </span>
            </label>
          );
        })}
        <p className="text-xs text-inkmute">{t.visibilityHint}</p>
      </fieldset>
    </StepSection>
  );
}

/** Schritt 4: eigene Ueberschrift (012/FR-001) mit Vorschau der Kopfzeile. */
export function LookStep({
  active,
  values,
  error,
  onChange,
}: StepProps & { onChange: (patch: Partial<WizardValues>) => void }) {
  const messages = useMessages();
  const t = messages.wizard.look;
  const defaultTitle = messages.header.defaultTitle;
  const preview = values.siteTitle.trim().replace(/\s+/g, " ") || defaultTitle;

  return (
    <StepSection id="look" active={active} error={error} description={t.description}>
      <div className="space-y-1.5">
        <Label htmlFor="siteTitle">{t.label}</Label>
        <Input
          id="siteTitle"
          name="siteTitle"
          value={values.siteTitle}
          onChange={(event) => onChange({ siteTitle: event.target.value })}
          placeholder={defaultTitle}
          maxLength={MAX_SITE_TITLE_LENGTH}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${errorId("look")} siteTitle-hint` : "siteTitle-hint"}
        />
        <StepError step="look" error={error} />
        <div className="flex items-start justify-between gap-3 text-xs text-inkmute">
          <p id="siteTitle-hint">
            {t.hint(defaultTitle)}
          </p>
          <span className="shrink-0 tabular-nums">
            {values.siteTitle.length}/{MAX_SITE_TITLE_LENGTH}
          </span>
        </div>
      </div>

      <div>
        <p className="text-xs font-medium text-inkmute">{t.preview}</p>
        <div
          aria-hidden="true"
          className="mt-1 break-words rounded-md bg-accent px-3 py-2.5 text-center text-base font-bold text-on-accent shadow-md"
        >
          {preview}
        </div>
      </div>

      <p className="text-xs text-inkmute">
        {t.imagesHint}
      </p>
    </StepSection>
  );
}

function SummaryBlock({
  title,
  step,
  onEdit,
  disabled,
  children,
}: {
  title: string;
  step: WizardStepId;
  onEdit: (step: WizardStepId) => void;
  disabled: boolean;
  children: ReactNode;
}) {
  const t = useMessages().wizard.review;
  return (
    <div className="rounded-md bg-soft p-3 ring-1 ring-rule">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-ink">{title}</h3>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => onEdit(step)}
          disabled={disabled}
          aria-label={t.editSection(title)}
          className="-my-2 min-h-10 gap-1 text-accent-strong"
        >
          <Pencil className="size-3.5" aria-hidden="true" />
          {t.edit}
        </Button>
      </div>
      <dl className="mt-1.5 space-y-1.5 text-sm">{children}</dl>
    </div>
  );
}

function SummaryRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-3 sm:grid-cols-[9rem_1fr]">
      <dt className="text-xs text-inkmute sm:pt-0.5">{label}</dt>
      <dd className="min-w-0 break-words text-ink">{children}</dd>
    </div>
  );
}

/** Schritt 5: Zusammenfassung mit "Ändern", Datenschutzhinweis (017/FR-010). */
export function ReviewStep({
  active,
  values,
  error,
  disabled,
  onEdit,
}: StepProps & { disabled: boolean; onEdit: (step: WizardStepId) => void }) {
  const locale = useLocale();
  const t = useMessages().wizard.review;
  const summary = summarizePoll(values, locale);

  return (
    <StepSection id="review" active={active} error={error} description={t.description}>
      <div className="space-y-3">
        <SummaryBlock title={stepName("topic", locale)} step="topic" onEdit={onEdit} disabled={disabled}>
          <SummaryRow label={t.title}>{summary.title}</SummaryRow>
          <SummaryRow label={t.organizer}>{summary.displayName}</SummaryRow>
        </SummaryBlock>

        <SummaryBlock title={stepName("options", locale)} step="options" onEdit={onEdit} disabled={disabled}>
          <SummaryRow label={optionCountLabel(summary.options.length, locale)}>
            <ol className="list-decimal space-y-0.5 pl-5">
              {summary.options.map((option, index) => (
                <li key={index}>{option}</li>
              ))}
            </ol>
          </SummaryRow>
        </SummaryBlock>

        <SummaryBlock title={stepName("rules", locale)} step="rules" onEdit={onEdit} disabled={disabled}>
          <SummaryRow label={t.end}>{summary.end}</SummaryRow>
          <SummaryRow label={t.votes}>
            <b>{summary.visibility}</b> – {summary.visibilityDescription}
          </SummaryRow>
        </SummaryBlock>

        <SummaryBlock title={stepName("look", locale)} step="look" onEdit={onEdit} disabled={disabled}>
          <SummaryRow label={t.siteTitle}>
            {summary.siteTitle}
            {summary.siteTitleIsDefault && <span className="text-inkmute">{t.isDefault}</span>}
          </SummaryRow>
        </SummaryBlock>
      </div>

      <StepError step="review" error={error} />

      {/* 003/FR-015: Information bei der Erhebung (Art. 13 DSGVO) */}
      <p className="text-xs text-inkmute">
        {t.privacy(RETENTION_MONTHS)} <PrivacyLink />
      </p>
    </StepSection>
  );
}
