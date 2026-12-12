"use client";

import { useActionState } from "react";

import {
  setOrganizerEmailAction,
  type SetOrganizerEmailState,
} from "@/app/poll/[token]/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLocale } from "@/components/i18n-provider";
import { LOCALE_NAMES, type Locale } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";
import { rich } from "@/lib/i18n/rich";
import { formatBerlin } from "@/lib/poll-end";

const initialState: SetOrganizerEmailState = {};

function errorMessages(locale: Locale): Record<NonNullable<SetOrganizerEmailState["error"]>, string> {
  const t = getMessages(locale);
  return {
    EMAIL_INVALID: t.mailForm.EMAIL_INVALID,
    FORBIDDEN: t.mailForm.FORBIDDEN,
    NOT_FOUND: t.common.pollGone,
    RATE_LIMITED: t.rateLimit.write,
    UNKNOWN: t.common.saveFailed,
  };
}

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
  /** 018: locale = Sprache, in der die Mail geschrieben wird. */
  mail: { email: string | null; sentAt: string | null; locale: Locale };
}) {
  const action = setOrganizerEmailAction.bind(null, pollToken);
  const [state, formAction, isPending] = useActionState(action, initialState);
  const locale = useLocale();
  const t = getMessages(locale);

  return (
    <form action={formAction} className="mt-4 border-t border-rule pt-3">
      <h2 className="text-sm font-bold text-ink">{t.mailForm.heading}</h2>
      <p className="mt-1 text-xs text-inkmute">
        {mail.email
          ? rich(t.mailForm.sendsTo, { email: <strong className="break-all text-ink">{mail.email}</strong> })
          : t.mailForm.intro}
      </p>
      {/* 018/FR-007: die Mail folgt der beim Speichern eingestellten Sprache. */}
      {mail.email && (
        <p className="mt-1 text-xs text-inkmute" data-mail-language>
          {t.mailForm.mailLanguage(LOCALE_NAMES[mail.locale])}
        </p>
      )}
      {mail.email && !endsAt && (
        <p className="mt-1 text-xs font-medium text-ink">
          {t.mailForm.needsEnd}
        </p>
      )}
      {mail.email && mail.sentAt && (
        <p className="mt-1 text-xs font-medium text-accent-strong">
          {t.mailForm.sentAt(formatBerlin(new Date(mail.sentAt), false, locale))}
        </p>
      )}
      <label htmlFor="organizer-email" className="mt-2 block text-xs font-medium text-ink">
        {t.mailForm.label}
      </label>
      <div className="mt-1 flex flex-wrap gap-2">
        <Input
          id="organizer-email"
          type="email"
          name="email"
          key={mail.email ?? "keine-adresse"}
          defaultValue={mail.email ?? ""}
          placeholder={t.mailForm.placeholder}
          maxLength={254}
          autoComplete="email"
          className="min-w-0 flex-1 basis-40"
        />
        <Button type="submit" name="mode" value="save" disabled={isPending} className="shrink-0">
          {t.common.save}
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
          {t.mailForm.removeAddress}
        </Button>
      )}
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
