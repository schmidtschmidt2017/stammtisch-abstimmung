"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { createPoll, type CreatePollState } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { useLocale, useMessages } from "@/components/i18n-provider";
import {
  LookStep,
  optionFieldId,
  OptionsStep,
  ReviewStep,
  RulesStep,
  TopicStep,
  WizardProgress,
  wizardHeadingId,
} from "@/components/poll-wizard-steps";
import {
  canRemoveOption,
  endPresets,
  enterGoesForward,
  findDuplicateOptions,
  firstInvalidStep,
  forwardAction,
  historyDirection,
  historyMove,
  INITIAL_WIZARD_VALUES,
  laterStep,
  navigate,
  optionFieldsToFill,
  previousStep,
  removeOptionAt,
  stepForError,
  stepFromHistory,
  validateStep,
  withWizardHistory,
  type EndPresetId,
  type HistoryDirection,
  type HistoryMove,
  type WizardChecks,
  type WizardError,
  type WizardStepId,
  type WizardValues,
} from "@/lib/poll-wizard";

const initialState: CreatePollState = {};

/** Fehler und der Schritt, in dem er steht (017/FR-004, FR-011). */
interface StepError {
  step: WizardStepId;
  code: WizardError;
}

/** Kennung dieses Formulars im Browser-Verlauf - Eintraege von frueher gehoeren nicht dazu. */
function newFormId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Position des aktuellen Verlaufseintrags, wo der Browser sie nennt (Navigation API), sonst null. */
function currentHistoryIndex(): number | null {
  const { navigation } = window as Window & { navigation?: { currentEntry?: { index: number } | null } };
  const index = navigation?.currentEntry?.index;
  return typeof index === "number" && index >= 0 ? index : null;
}

/**
 * 017/FR-015: Jeder Schritt ist ein Eintrag im Browser-Verlauf, damit die
 * Zurueck-Taste bzw. die Zurueck-Geste des Handys zum vorigen Schritt fuehrt
 * statt von der Seite weg (die Eingaben waeren sonst verloren). Ohne URL-
 * Aenderung; Next.js uebernimmt seine Angaben in den Eintrag. Was bei
 * Zurueck/Vor passiert, entscheidet `onTraverse` (historyMove aus
 * lib/poll-wizard.ts); hier wird nur weitergegangen oder umgeschrieben.
 */
function useStepHistory(
  step: WizardStepId,
  onTraverse: (state: unknown, formId: string, direction: HistoryDirection | null) => HistoryMove,
) {
  const formId = useRef<string | null>(null);
  const lastIndex = useRef<number | null>(null);
  const traverse = useRef(onTraverse);

  useEffect(() => {
    traverse.current = onTraverse;
  });

  useEffect(() => {
    if (!formId.current) {
      // Erster Lauf: den aktuellen Eintrag als ersten Schritt markieren.
      formId.current = newFormId();
      window.history.replaceState(withWizardHistory(window.history.state, formId.current, step), "");
    } else if (stepFromHistory(window.history.state, formId.current) !== step) {
      window.history.pushState(withWizardHistory(window.history.state, formId.current, step), "");
    }
    lastIndex.current = currentHistoryIndex();
  }, [step]);

  useEffect(() => {
    function handlePopState(event: PopStateEvent) {
      const id = formId.current;
      if (!id) return;
      const index = currentHistoryIndex();
      const direction = historyDirection(lastIndex.current, index);
      lastIndex.current = index;
      const move = traverse.current(event.state, id, direction);
      if (move.action === "skip") {
        if (move.direction === "back") window.history.back();
        else window.history.forward();
      } else if (move.action === "show" && move.relabel) {
        // Nach vorne gesperrt: den Eintrag auf den angezeigten Schritt umschreiben.
        window.history.replaceState(withWizardHistory(window.history.state, id, move.step), "");
      }
    }
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);
}

/**
 * Neue Abstimmung erstellen in fuenf Schritten (specs/017-erstellen-in-schritten).
 * Alle Schritte bleiben im DOM, die Felder sind kontrolliert: Beim Hin- und
 * Herschalten geht nichts verloren, und beim Absenden enthaelt FormData alle
 * Felder wie bisher (title, displayName, options, endsAt, voteVisibility,
 * siteTitle). createPoll prueft weiterhin alles selbst.
 */
export function PollForm() {
  const [state, formAction, isPending] = useActionState(
    createPoll,
    initialState,
  );
  const [values, setValues] = useState<WizardValues>(INITIAL_WIZARD_VALUES);
  // Stabile Keys fuer die Vorschlagsfelder, damit Entfernen den Fokus nicht verschiebt.
  const [optionKeys, setOptionKeys] = useState(() => INITIAL_WIZARD_VALUES.options.map((_, index) => index));
  const nextOptionKey = useRef(INITIAL_WIZARD_VALUES.options.length);
  const [step, setStep] = useState<WizardStepId>("topic");
  // Weitester erreichter Schritt: Haken und Fortschrittsbalken (017/FR-002).
  const [furthest, setFurthest] = useState<WizardStepId>("topic");
  const [error, setError] = useState<StepError | null>(null);
  const [endPreset, setEndPreset] = useState<EndPresetId | null>(null);
  // Ende halb ausgefuellt (z. B. Datum ohne Uhrzeit) - 017/FR-016.
  const [endIncomplete, setEndIncomplete] = useState(false);
  const endsAtRef = useRef<HTMLInputElement>(null);
  // Nach "Ändern" auf der Pruefseite fuehrt der Hauptknopf direkt zurueck.
  const [returnToReview, setReturnToReview] = useState(false);
  // Neues Objekt = neuer Fokuswunsch, auch fuer dasselbe Element.
  const [focusTarget, setFocusTarget] = useState<{ id: string } | null>(null);
  const [lastState, setLastState] = useState(state);
  const locale = useLocale();
  const t = useMessages().wizard;

  // 017/FR-011: Serverfehler dem Schritt zuordnen und dorthin springen
  // ("Informationen aus vorherigen Renders speichern" statt useEffect).
  if (state !== lastState) {
    setLastState(state);
    if (state.error) {
      const target = stepForError(state.error);
      setStep(target);
      setError({ step: target, code: state.error });
      setFocusTarget({ id: wizardHeadingId(target) });
    }
  }

  // 017/FR-013: Fokus auf die Ueberschrift des neuen Schritts bzw. das
  // fehlerhafte oder neue Feld - erst nach dem Rendern, wenn es sichtbar ist.
  useEffect(() => {
    if (focusTarget) {
      document.getElementById(focusTarget.id)?.focus();
    }
  }, [focusTarget]);

  /** Was nur das Eingabefeld weiss: Ende halb ausgefuellt (017/FR-016); gleicht auch die Anzeige ab. */
  function browserChecks(): WizardChecks {
    const endIsIncomplete = endsAtRef.current?.validity.badInput === true;
    setEndIncomplete(endIsIncomplete);
    return { endIncomplete: endIsIncomplete };
  }

  /** Feld, das zu einem Fehler im aktuellen Schritt gehoert. */
  function fieldForError(code: WizardError, current: WizardValues): string {
    switch (code) {
      case "TITLE_REQUIRED":
        return "title";
      case "OPTIONS_REQUIRED":
      case "OPTIONS_DUPLICATE": {
        const index =
          code === "OPTIONS_DUPLICATE"
            ? (findDuplicateOptions(current.options)[0] ?? 0)
            : (optionFieldsToFill(current.options)[0] ?? 0);
        return optionFieldId(optionKeys[index]);
      }
      case "END_INVALID":
      case "END_IN_PAST":
      case "END_TOO_FAR":
        return "endsAt";
      case "SITE_TITLE_TOO_LONG":
        return "siteTitle";
      default:
        return wizardHeadingId(step);
    }
  }

  /** Ergebnis einer Navigation anzeigen: Schritt, Meldung, Fokus. */
  function show(result: { step: WizardStepId; error: WizardError | null }) {
    setError(result.error ? { step: result.step, code: result.error } : null);
    if (result.step === "review") {
      setReturnToReview(false);
    }
    if (result.step !== step) {
      setStep(result.step);
      setFurthest((current) => laterStep(current, result.step));
      setFocusTarget({ id: wizardHeadingId(result.step) });
    } else if (result.error) {
      setFocusTarget({ id: fieldForError(result.error, values) });
    }
  }

  /** 017/FR-004: Zurueck immer, nach vorne nur ueber gueltige Schritte. */
  function goTo(target: WizardStepId) {
    // Klick auf den aktuellen Schritt aendert nichts - eine Meldung bleibt stehen.
    if (target === step) return;
    show(navigate(step, target, values, new Date(), browserChecks()));
  }

  /** 017/FR-015: Zurueck-/Vor-Taste des Browsers - nach vorne mit derselben Sperre. */
  function traverseHistory(state: unknown, formId: string, direction: HistoryDirection | null): HistoryMove {
    const move = historyMove({
      state,
      formId,
      current: step,
      direction,
      values,
      now: new Date(),
      checks: browserChecks(),
    });
    if (move.action === "show") show(move);
    return move;
  }

  function goForward() {
    const action = forwardAction(step, returnToReview, locale);
    if (action) goTo(action.target);
  }

  function goBack() {
    const target = previousStep(step);
    if (target) goTo(target);
  }

  function editStep(target: WizardStepId) {
    setReturnToReview(true);
    goTo(target);
  }

  /** Nach einem Fehlversuch live neu pruefen. */
  function revalidate(current: WizardValues) {
    if (error && error.step !== "review") {
      const code = validateStep(error.step, current, new Date(), browserChecks());
      setError(code ? { step: error.step, code } : null);
    }
  }

  /** Eingaben uebernehmen. */
  function update(patch: Partial<WizardValues>) {
    const next = { ...values, ...patch };
    setValues(next);
    revalidate(next);
  }

  function changeOption(index: number, text: string) {
    update({ options: values.options.map((current, position) => (position === index ? text : current)) });
  }

  function addOption() {
    const key = nextOptionKey.current;
    nextOptionKey.current += 1;
    setOptionKeys([...optionKeys, key]);
    update({ options: [...values.options, ""] });
    setFocusTarget({ id: optionFieldId(key) });
  }

  function removeOption(index: number) {
    if (!canRemoveOption(values.options)) return;
    const keys = removeOptionAt(optionKeys, index);
    setOptionKeys(keys);
    update({ options: removeOptionAt(values.options, index) });
    // Fokus auf das Feld, das nachrueckt, sonst auf das davor.
    setFocusTarget({ id: optionFieldId(keys[Math.min(index, keys.length - 1)]) });
  }

  function changeEndsAt(value: string, incomplete: boolean) {
    setEndPreset(null);
    setEndIncomplete(incomplete);
    update({ endsAt: value });
  }

  /** Halb ausgefuellt feuert kein onChange - darum beim Tippen und Verlassen nachsehen. */
  function checkEndsAt(incomplete: boolean) {
    if (incomplete === endIncomplete) return;
    setEndIncomplete(incomplete);
    revalidate(values);
  }

  function choosePreset(id: EndPresetId) {
    const preset = endPresets(new Date(), locale).find((entry) => entry.id === id);
    if (!preset) return;
    // Ein halb ausgefuelltes Feld hat schon den Wert "" - React leert es dann nicht selbst.
    if (endsAtRef.current) endsAtRef.current.value = preset.value;
    setEndPreset(id);
    setEndIncomplete(false);
    update({ endsAt: preset.value });
  }

  // 017/FR-012: Enter in einem Feld der Schritte 1-4 = Weiter, nicht Absenden.
  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    if (!enterGoesForward(step, event.target instanceof HTMLInputElement)) return;
    event.preventDefault();
    goForward();
  }

  // Per onSubmit statt nur <form action>: sonst leert React 19 das Formular
  // auch bei einer Fehlermeldung (z. B. der Bremse, 005/FR-008). Das
  // action-Attribut bleibt fuer das Absenden vor der Hydration (POST statt
  // GET mit den Eingaben in der URL).
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (step !== "review") {
      goForward();
      return;
    }
    // Zeit kann vergangen sein (z. B. Ende jetzt in der Vergangenheit).
    const invalid = firstInvalidStep(values, new Date(), undefined, browserChecks());
    if (invalid) {
      show(invalid);
      return;
    }
    setError(null);
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  useStepHistory(step, traverseHistory);

  const errorFor = (id: WizardStepId) => (error?.step === id ? error.code : null);
  // "Kein Ende" ist gedrueckt, solange das Feld leer ist - nicht bei halber Eingabe.
  const activePreset: EndPresetId | null = endIncomplete
    ? null
    : values.endsAt.trim() === ""
      ? "none"
      : endPreset;
  const forward = forwardAction(step, returnToReview, locale);

  return (
    <form
      action={formAction}
      onSubmit={handleSubmit}
      onKeyDown={handleKeyDown}
      noValidate
      className="space-y-6"
    >
      <WizardProgress current={step} furthest={furthest} onSelect={goTo} disabled={isPending} />

      <TopicStep active={step === "topic"} values={values} error={errorFor("topic")} onChange={update} />
      <OptionsStep
        active={step === "options"}
        values={values}
        error={errorFor("options")}
        optionKeys={optionKeys}
        onOptionChange={changeOption}
        onAdd={addOption}
        onRemove={removeOption}
      />
      <RulesStep
        active={step === "rules"}
        values={values}
        error={errorFor("rules")}
        activePreset={activePreset}
        endIncomplete={endIncomplete}
        endsAtRef={endsAtRef}
        onEndsAtChange={changeEndsAt}
        onEndsAtCheck={checkEndsAt}
        onPreset={choosePreset}
        onVisibilityChange={(voteVisibility) => update({ voteVisibility })}
      />
      <LookStep active={step === "look"} values={values} error={errorFor("look")} onChange={update} />
      <ReviewStep
        active={step === "review"}
        values={values}
        error={errorFor("review")}
        disabled={isPending}
        onEdit={editStep}
      />

      {/* 017/FR-003: Zurueck und Weiter bzw. Erstellen */}
      <div className="flex items-center gap-3 border-t border-rule pt-4">
        {step !== "topic" && (
          <Button type="button" variant="outline" onClick={goBack} disabled={isPending} className="gap-1 pl-3">
            <ChevronLeft className="size-4" aria-hidden="true" />
            {t.back}
          </Button>
        )}
        {/* Verschiedene keys: React legt ein neues <button> an, statt nur den
            type zu wechseln. Sonst fuehrt der Browser einen Klick oder Enter
            auf "Weiter" in Schritt 4 nach dem Umschalten noch als Absenden aus
            und die Abstimmung entsteht, ohne dass "Prüfen" zu sehen war. */}
        {forward ? (
          <Button key="next" type="button" onClick={goForward} className="ml-auto gap-1 pr-3">
            {forward.label}
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
        ) : (
          <Button key="create" type="submit" disabled={isPending} className="flex-1 py-3">
            {isPending ? t.creating : t.create}
          </Button>
        )}
      </div>
    </form>
  );
}
