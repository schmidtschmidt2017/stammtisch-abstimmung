"use client";

import { useActionState } from "react";

import {
  setOrganizerEmailAction,
  type SetOrganizerEmailState,
} from "@/app/poll/[token]/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { POLL_NOT_FOUND_MESSAGE } from "@/lib/access-rules";
import { RATE_LIMIT_MESSAGES } from "@/lib/limits";
import { formatBerlin } from "@/lib/poll-end";

const initialState: SetOrganizerEmailState = {};

const ERROR_MESSAGES: Record<NonNullable<SetOrganizerEmailState["error"]>, string> = {
  EMAIL_INVALID: "Bitte gib eine gültige E-Mail-Adresse ein.",
  FORBIDDEN: "Nur der Organisator kann die Adresse ändern.",
  NOT_FOUND: POLL_NOT_FOUND_MESSAGE,
  RATE_LIMITED: RATE_LIMIT_MESSAGES.write,
  UNKNOWN: "Speichern fehlgeschlagen. Bitte versuche es erneut.",
};

/**
 * 007/US1: optionale Adresse des Organisators fuer die Ergebnis-Mail. Wird
 * nur dem Organisator gerendert (FR-003).
 */
export function PollMailForm({
  pollToken,
  endsAt,
  mail,
}: {
  pollToken: string;
  endsAt: string | null;
  mail: { email: string | null; sentAt: string | null };
}) {
  const action = setOrganizerEmailAction.bind(null, pollToken);
  const [state, formAction, isPending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="mt-4 border-t border-rule pt-3">
      <h2 className="text-sm font-bold text-ink">Ergebnis per E-Mail (optional)</h2>
      <p className="mt-1 text-xs text-inkmute">
        {mail.email ? (
          <>
            Ergebnis geht an <strong className="break-all text-ink">{mail.email}</strong>. Die
            Adresse sieht niemand sonst.
          </>
        ) : (
          "Trag deine Adresse ein, dann bekommst du am Ende das Ergebnis mit allen Stimmen und Argumenten. Die Adresse sieht niemand sonst."
        )}
      </p>
      {mail.email && !endsAt && (
        <p className="mt-1 text-xs font-medium text-ink">
          Die Mail wird verschickt, sobald die Abstimmung endet – lege dafür ein Ende fest.
        </p>
      )}
      {mail.email && mail.sentAt && (
        <p className="mt-1 text-xs font-medium text-accent-strong">
          Ergebnis-Mail verschickt am {formatBerlin(new Date(mail.sentAt))}.
        </p>
      )}
      <label htmlFor="organizer-email" className="mt-2 block text-xs font-medium text-ink">
        E-Mail-Adresse
      </label>
      <div className="mt-1 flex flex-wrap gap-2">
        <Input
          id="organizer-email"
          type="email"
          name="email"
          key={mail.email ?? "keine-adresse"}
          defaultValue={mail.email ?? ""}
          placeholder="name@beispiel.de"
          maxLength={254}
          autoComplete="email"
          className="min-w-0 flex-1 basis-40"
        />
        <Button type="submit" name="mode" value="save" disabled={isPending} className="shrink-0">
          Speichern
        </Button>
      </div>
      {mail.email && (
        <Button
          type="submit"
          name="mode"
          value="remove"
          variant="outline"
          disabled={isPending}
          className="mt-2"
          // Beim Entfernen darf das Pflichtformat des Feldes nicht stoeren.
          formNoValidate
        >
          Adresse entfernen
        </Button>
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
