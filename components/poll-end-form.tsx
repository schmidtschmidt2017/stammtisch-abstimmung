"use client";

import { useActionState } from "react";

import { setPollEndAction, type SetPollEndState } from "@/app/poll/[token]/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { POLL_NOT_FOUND_MESSAGE } from "@/lib/access-rules";
import { RATE_LIMIT_MESSAGES } from "@/lib/limits";
import { formatBerlin, POLL_END_MESSAGES, utcToBerlinLocalInput } from "@/lib/poll-end";

const initialState: SetPollEndState = {};

const ERROR_MESSAGES: Record<NonNullable<SetPollEndState["error"]>, string> = {
  END_INVALID: POLL_END_MESSAGES.END_INVALID,
  END_IN_PAST: POLL_END_MESSAGES.END_IN_PAST,
  END_TOO_FAR: POLL_END_MESSAGES.END_TOO_FAR,
  FORBIDDEN: "Nur der Organisator kann das Ende ändern.",
  NOT_FOUND: POLL_NOT_FOUND_MESSAGE,
  RATE_LIMITED: RATE_LIMIT_MESSAGES.write,
  UNKNOWN: "Speichern fehlgeschlagen. Bitte versuche es erneut.",
};

/**
 * 006/US3: Organisator setzt, verschiebt oder entfernt das Ende oder beendet
 * sofort. Welcher Knopf gedrueckt wurde, steht im Feld "mode".
 */
export function PollEndForm({ pollToken, endsAt }: { pollToken: string; endsAt: string | null }) {
  const action = setPollEndAction.bind(null, pollToken);
  const [state, formAction, isPending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="mt-4 border-t border-rule pt-3">
      <h2 className="text-sm font-bold text-ink">Ende der Abstimmung</h2>
      <p className="mt-1 text-xs text-inkmute">
        {endsAt ? <>Aktuell: {formatBerlin(new Date(endsAt))}</> : "Aktuell: kein Ende festgelegt"}
      </p>
      <label htmlFor="poll-end-input" className="mt-2 block text-xs font-medium text-ink">
        Neues Ende (deutsche Zeit)
      </label>
      <div className="mt-1 flex flex-wrap gap-2">
        <Input
          id="poll-end-input"
          type="datetime-local"
          name="endsAt"
          // Key: nach dem Speichern die neue Vorbelegung zeigen.
          key={endsAt ?? "kein-ende"}
          defaultValue={endsAt ? utcToBerlinLocalInput(new Date(endsAt)) : ""}
          className="min-w-0 flex-1 basis-40"
        />
        <Button type="submit" name="mode" value="set" disabled={isPending} className="shrink-0">
          Speichern
        </Button>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button
          type="submit"
          name="mode"
          value="now"
          variant="outline"
          disabled={isPending}
          onClick={(event) => {
            if (!window.confirm("Abstimmung jetzt beenden? Danach kann niemand mehr etwas eintragen.")) {
              event.preventDefault();
            }
          }}
        >
          Jetzt beenden
        </Button>
        {endsAt && (
          <Button type="submit" name="mode" value="clear" variant="outline" disabled={isPending}>
            Ende entfernen
          </Button>
        )}
      </div>
      {state.error && (
        <p role="alert" className="mt-2 text-sm font-medium text-red-600">
          {ERROR_MESSAGES[state.error]}
        </p>
      )}
      {state.ok && !isPending && (
        <p role="status" className="mt-2 text-sm text-inkmute">
          Gespeichert.
        </p>
      )}
    </form>
  );
}
