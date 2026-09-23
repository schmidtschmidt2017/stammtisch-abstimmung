"use client";

import { useActionState } from "react";

import { addOptionAction, type AddOptionState } from "@/app/poll/[token]/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const initialState: AddOptionState = {};

const ERROR_MESSAGES: Record<NonNullable<AddOptionState["error"]>, string> = {
  TEXT_REQUIRED: "Bitte gib einen Vorschlag ein.",
  NAME_REQUIRED: "Bitte setze zuerst deinen Namen.",
  UNKNOWN: "Vorschlag konnte nicht gespeichert werden. Bitte versuche es erneut.",
};

/**
 * US-B4: Formular zum Ergaenzen einer eigenen Option.
 */
export function OptionAddForm({ pollToken }: { pollToken: string }) {
  const action = addOptionAction.bind(null, pollToken);
  const [state, formAction, isPending] = useActionState(action, initialState);

  return (
    <div className="mt-4">
      <form action={formAction} className="flex gap-2">
        <Input
          name="text"
          placeholder="Eigenen Vorschlag hinzufügen"
          required
        />
        <Button type="submit" disabled={isPending} className="shrink-0">
          Hinzufügen
        </Button>
      </form>
      {state.error && (
        <p role="alert" className="mt-1 text-sm font-medium text-red-600">
          {ERROR_MESSAGES[state.error]}
        </p>
      )}
    </div>
  );
}
