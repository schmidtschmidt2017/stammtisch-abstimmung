"use client";

import { useActionState } from "react";

import { setPollEndAction, type SetPollEndState } from "@/app/poll/[token]/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLocale } from "@/components/i18n-provider";
import type { Locale } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";
import { formatBerlin, utcToBerlinLocalInput } from "@/lib/poll-end";

const initialState: SetPollEndState = {};

function errorMessages(locale: Locale): Record<NonNullable<SetPollEndState["error"]>, string> {
  const t = getMessages(locale);
  return {
    END_INVALID: t.pollEnd.END_INVALID,
    END_IN_PAST: t.pollEnd.END_IN_PAST,
    END_TOO_FAR: t.pollEnd.END_TOO_FAR,
    FORBIDDEN: t.pollEndForm.FORBIDDEN,
    NOT_FOUND: t.common.pollGone,
    RATE_LIMITED: t.rateLimit.write,
    UNKNOWN: t.common.saveFailed,
  };
}

/**
 * 006/US3: Organisator setzt, verschiebt oder entfernt das Ende oder beendet
 * sofort. Welcher Knopf gedrueckt wurde, steht im Feld "mode".
 */
export function PollEndForm({ pollToken, endsAt }: { pollToken: string; endsAt: string | null }) {
  const action = setPollEndAction.bind(null, pollToken);
  const [state, formAction, isPending] = useActionState(action, initialState);
  const locale = useLocale();
  const t = getMessages(locale);

  return (
    <form action={formAction} className="mt-4 border-t border-rule pt-3">
      <h4 className="text-sm font-bold text-ink">{t.pollEndForm.heading}</h4>
      <p className="mt-1 text-xs text-inkmute">
        {endsAt ? t.pollEndForm.current(formatBerlin(new Date(endsAt), false, locale)) : t.pollEndForm.currentNone}
      </p>
      <label htmlFor="poll-end-input" className="mt-2 block text-xs font-medium text-ink">
        {t.pollEndForm.newEnd}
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
          {t.common.save}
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
            if (!window.confirm(t.pollEndForm.confirmEndNow)) {
              event.preventDefault();
            }
          }}
        >
          {t.pollEndForm.endNow}
        </Button>
        {endsAt && (
          <Button type="submit" name="mode" value="clear" variant="outline" disabled={isPending}>
            {t.pollEndForm.clearEnd}
          </Button>
        )}
      </div>
      {state.error && (
        <p role="alert" className="mt-2 text-sm font-medium text-red-600">
          {errorMessages(locale)[state.error]}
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
