"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";

import { addOptionAction, type AddOptionState } from "@/app/poll/[token]/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LIMIT_MESSAGES, remainingOptions } from "@/lib/limits";

const initialState: AddOptionState = {};

const ERROR_MESSAGES: Record<NonNullable<AddOptionState["error"]>, string> = {
  TEXT_REQUIRED: "Bitte gib einen Vorschlag ein.",
  NAME_REQUIRED: "Bitte setze zuerst deinen Namen.",
  OPTION_LIMIT_REACHED: LIMIT_MESSAGES.optionLimitReached,
  UNKNOWN: "Vorschlag konnte nicht gespeichert werden. Bitte versuche es erneut.",
};

/**
 * US-B4: Formular zum Ergaenzen einer eigenen Option.
 * 004: zeigt Mitgliedern die verbleibenden Vorschlaege (FR-015).
 *
 * Kein <form action>: React 19 setzt das Formular danach zurueck, auch bei
 * einer Fehlermeldung - der Text soll dann aber stehen bleiben (FR-018,
 * research.md Punkt 6). Geleert wird nur nach Erfolg.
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

  if (limitsApply && remaining === 0) {
    return (
      <p className="mt-4 rounded-md bg-soft p-3 text-sm text-inkmute ring-1 ring-rule">
        {LIMIT_MESSAGES.optionsExhausted}
      </p>
    );
  }

  return (
    <div className="mt-4">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input
          name="text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Eigenen Vorschlag hinzufügen"
          aria-label="Eigener Vorschlag"
          required
          className="min-w-0"
        />
        <Button type="submit" disabled={isPending} className="shrink-0">
          Hinzufügen
        </Button>
      </form>
      {limitsApply && (
        <p className="mt-1 text-xs text-inkmute">
          {LIMIT_MESSAGES.optionsRemaining(remaining)}
        </p>
      )}
      {state.error && (
        <p role="alert" className="mt-1 text-sm font-medium text-red-600">
          {ERROR_MESSAGES[state.error]}
        </p>
      )}
    </div>
  );
}
