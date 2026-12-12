"use client";

import { useActionState } from "react";

import { setVoteVisibilityAction, type SetVoteVisibilityState } from "@/app/poll/[token]/actions";
import { Button } from "@/components/ui/button";
import { useMessages } from "@/components/i18n-provider";
import type { Messages } from "@/lib/i18n/messages";
import type { VoteVisibility } from "@/lib/vote-visibility";

const initialState: SetVoteVisibilityState = {};

function errorMessages(t: Messages): Record<NonNullable<SetVoteVisibilityState["error"]>, string> {
  return {
    VOTES_EXIST: t.visibility.VOTES_EXIST,
    FORBIDDEN: t.visibility.FORBIDDEN,
    NOT_FOUND: t.common.pollGone,
    RATE_LIMITED: t.rateLimit.write,
    UNKNOWN: t.common.saveFailed,
  };
}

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
  const t = useMessages();
  const v = t.visibility;

  return (
    <form action={formAction} className="mt-4 border-t border-rule pt-3">
      <h4 className="text-sm font-bold text-ink">{v.heading}</h4>
      <p className="mt-1 text-xs text-inkmute">{v.notice[voteVisibility]}</p>
      {canChange ? (
        <>
          <fieldset className="mt-2 space-y-1" key={voteVisibility}>
            <legend className="sr-only">{v.legend}</legend>
            <label className="flex items-start gap-2 text-sm text-ink">
              <input
                type="radio"
                name="voteVisibility"
                value="open"
                defaultChecked={voteVisibility === "open"}
                className="mt-1 accent-accent"
              />
              <span>
                <b>{v.choices.open.label}</b> – {v.choices.open.description}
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
                <b>{v.choices.secret.label}</b> – {v.choices.secret.description}
              </span>
            </label>
          </fieldset>
          <Button type="submit" disabled={isPending} className="mt-2">
            {t.common.save}
          </Button>
          <p className="mt-1 text-xs text-inkmute">{v.changeable}</p>
        </>
      ) : (
        <p className="mt-1 text-xs text-inkmute">
          {v.locked}
        </p>
      )}
      {state.error && (
        <p role="alert" className="mt-2 text-sm font-medium text-red-600">
          {errorMessages(t)[state.error]}
        </p>
      )}
      {state.ok && !isPending && (
        <p role="status" className="mt-2 text-sm text-inkmute">
          {t.common.saved}
        </p>
      )}
    </form>
  );
}
