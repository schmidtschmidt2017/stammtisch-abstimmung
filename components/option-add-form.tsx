"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";

import { addOptionAction, type AddOptionState } from "@/app/poll/[token]/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useIsReadOnly } from "@/components/poll-status";
import { useMessages } from "@/components/i18n-provider";
import type { Messages } from "@/lib/i18n/messages";
import { remainingOptions } from "@/lib/limits";

const initialState: AddOptionState = {};

function errorMessages(t: Messages): Record<NonNullable<AddOptionState["error"]>, string> {
  return {
    TEXT_REQUIRED: t.addOption.TEXT_REQUIRED,
    NAME_REQUIRED: t.common.nameRequired,
    OPTION_LIMIT_REACHED: t.limits.optionLimitReached,
    RATE_LIMITED: t.rateLimit.write,
    POLL_ENDED: t.pollEnd.POLL_ENDED,
    BLOCKED: t.pollEnd.BLOCKED,
    UNKNOWN: t.addOption.UNKNOWN,
  };
}

/**
 * US-B4: Formular zum Ergaenzen einer eigenen Option.
 * 004: zeigt Mitgliedern die verbleibenden Vorschlaege (FR-015).
 *
 * Abgeschickt wird per onSubmit + startTransition: Mit <form action> allein
 * setzt React 19 das Formular nach jeder Action zurueck, auch bei einer
 * Fehlermeldung - der Text soll dann aber stehen bleiben (FR-018,
 * research.md Punkt 6). Geleert wird nur nach Erfolg. Das action-Attribut
 * bleibt trotzdem gesetzt: Vor der Hydration postet das Formular so an die
 * Server Action statt per GET mit dem Text in der URL. Nach der Hydration
 * fuehrt React es nicht zusaetzlich aus, weil onSubmit schon eine
 * Transition gestartet hat.
 */
export function OptionAddForm({
  pollToken,
  limitsApply,
  ownOptionCount,
}: {
  pollToken: string;
  limitsApply: boolean;
  ownOptionCount: number;
}) {
  const action = addOptionAction.bind(null, pollToken);
  const [state, formAction, isPending] = useActionState(action, initialState);
  const [text, setText] = useState("");
  const t = useMessages();
  const [lastState, setLastState] = useState(state);

  // Nach Erfolg leeren ("Informationen aus vorherigen Renders speichern"
  // statt useEffect).
  if (state !== lastState) {
    setLastState(state);
    if (state.ok) {
      setText("");
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  const remaining = remainingOptions(ownOptionCount);
  // 006: nach dem Ende keine neuen Vorschlaege - live ausgeblendet.
  const ended = useIsReadOnly();
  if (ended) {
    return null;
  }

  // 010: nicht ausblenden, solange noch Text im Feld steht - eine
  // automatische Aktualisierung darf keinen Entwurf verschlucken.
  if (limitsApply && remaining === 0 && text === "") {
    return (
      <p className="mt-4 rounded-md bg-soft p-3 text-sm text-inkmute ring-1 ring-rule">
        {t.limits.optionsExhausted}
      </p>
    );
  }

  return (
    <div className="mt-4">
      <form action={formAction} onSubmit={handleSubmit} className="flex flex-wrap gap-2">
        <Input
          name="text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={t.addOption.placeholder}
          aria-label={t.addOption.label}
          required
          className="min-w-0 flex-1 basis-40"
        />
        <Button type="submit" disabled={isPending} className="shrink-0">
          {t.common.add}
        </Button>
      </form>
      {/* Nach einer Ablehnung aus einem veralteten Tab waere die Zahl
          falsch - dann steht nur die Meldung da, bis die Seite neu laedt. */}
      {limitsApply && state.error !== "OPTION_LIMIT_REACHED" && (
        <p className="mt-1 text-xs text-inkmute">
          {t.limits.optionsRemaining(remaining)}
        </p>
      )}
      {state.error && (
        <p role="alert" className="mt-1 text-sm font-medium text-red-600">
          {errorMessages(t)[state.error]}
        </p>
      )}
    </div>
  );
}
