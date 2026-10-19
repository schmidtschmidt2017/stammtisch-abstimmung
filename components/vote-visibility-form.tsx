"use client";

import { useActionState } from "react";

import { setVoteVisibilityAction, type SetVoteVisibilityState } from "@/app/poll/[token]/actions";
import { Button } from "@/components/ui/button";
import { POLL_NOT_FOUND_MESSAGE } from "@/lib/access-rules";
import { RATE_LIMIT_MESSAGES } from "@/lib/limits";
import { VOTE_VISIBILITY_NOTICE, type VoteVisibility } from "@/lib/vote-visibility";

const initialState: SetVoteVisibilityState = {};

const ERROR_MESSAGES: Record<NonNullable<SetVoteVisibilityState["error"]>, string> = {
  VOTES_EXIST: "Es wurde schon abgestimmt – die Einstellung lässt sich nicht mehr ändern.",
  FORBIDDEN: "Nur der Organisator kann das ändern.",
  NOT_FOUND: POLL_NOT_FOUND_MESSAGE,
  RATE_LIMITED: RATE_LIMIT_MESSAGES.write,
  UNKNOWN: "Speichern fehlgeschlagen. Bitte versuche es erneut.",
};

/** 016/FR-005: offen oder geheim - umstellbar bis zur ersten Stimme (nur Organisator). */
export function VoteVisibilityForm({
  pollToken,
  voteVisibility,
  canChange,
}: {
  pollToken: string;
  voteVisibility: VoteVisibility;
  canChange: boolean;
}) {
  const action = setVoteVisibilityAction.bind(null, pollToken);
  const [state, formAction, isPending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="mt-4 border-t border-rule pt-3">
      <h2 className="text-sm font-bold text-ink">Offen oder geheim</h2>
      <p className="mt-1 text-xs text-inkmute">{VOTE_VISIBILITY_NOTICE[voteVisibility]}</p>
      {canChange ? (
        <>
          <fieldset className="mt-2 space-y-1" key={voteVisibility}>
            <legend className="sr-only">Wer sieht, wofür abgestimmt wurde?</legend>
            <label className="flex items-start gap-2 text-sm text-ink">
              <input
                type="radio"
                name="voteVisibility"
                value="open"
                defaultChecked={voteVisibility === "open"}
                className="mt-1 accent-accent"
              />
              <span>
                <b>Offen</b> – bei jedem Vorschlag steht, wer dafür gestimmt hat.
              </span>
            </label>
            <label className="flex items-start gap-2 text-sm text-ink">
              <input
                type="radio"
                name="voteVisibility"
                value="secret"
                defaultChecked={voteVisibility === "secret"}
                className="mt-1 accent-accent"
              />
              <span>
                <b>Geheim</b> – alle sehen nur die Anzahl der Stimmen.
              </span>
            </label>
          </fieldset>
          <Button type="submit" disabled={isPending} className="mt-2">
            Speichern
          </Button>
          <p className="mt-1 text-xs text-inkmute">Änderbar, bis die erste Stimme abgegeben ist.</p>
        </>
      ) : (
        <p className="mt-1 text-xs text-inkmute">
          Festgelegt, weil schon abgestimmt wurde – so wird niemand nachträglich sichtbar.
        </p>
      )}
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
