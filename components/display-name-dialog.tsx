"use client";

import { useActionState } from "react";

import { setDisplayNameAction, type SetDisplayNameState } from "@/app/poll/[token]/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MAX_DISPLAY_NAME_LENGTH } from "@/lib/validation";

const initialState: SetDisplayNameState = {};

/**
 * US-B2 AC1: Fragt vor jeder weiteren Interaktion nach einem Anzeigenamen,
 * solange noch keiner fuer diese Abstimmung gespeichert ist.
 */
export function DisplayNameDialog({ pollToken }: { pollToken: string }) {
  const action = setDisplayNameAction.bind(null, pollToken);
  const [state, formAction, isPending] = useActionState(action, initialState);

  return (
    <div className="mt-3 rounded-md bg-soft px-3.5 py-3 ring-1 ring-rule">
      <Label htmlFor="displayName">Bitte gib zuerst deinen Namen ein</Label>
      <p className="text-xs text-inkmute">
        Erst danach kannst du Vorschläge machen und abstimmen. Dein Name
        erscheint bei deinen Optionen. Kein Konto nötig.
      </p>
      <form action={formAction} className="mt-2 flex gap-2">
        <Input
          id="displayName"
          name="displayName"
          placeholder="Dein Name"
          maxLength={MAX_DISPLAY_NAME_LENGTH}
          required
        />
        <Button type="submit" disabled={isPending} className="shrink-0">
          Weiter
        </Button>
      </form>
      {state.error === "NAME_REQUIRED" && (
        <p role="alert" className="mt-1 text-sm font-medium text-red-600">
          Bitte gib einen Namen ein.
        </p>
      )}
    </div>
  );
}
