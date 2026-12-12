"use client";

import { startTransition, useActionState, type FormEvent } from "react";

import { setDisplayNameAction, type SetDisplayNameState } from "@/app/poll/[token]/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PrivacyLink } from "@/components/privacy-link";
import { useMessages } from "@/components/i18n-provider";
import { MAX_DISPLAY_NAME_LENGTH } from "@/lib/validation";
import type { VoteVisibility } from "@/lib/vote-visibility";

const initialState: SetDisplayNameState = {};

/**
 * US-B2 AC1: Fragt vor jeder weiteren Interaktion nach einem Anzeigenamen,
 * solange noch keiner fuer diese Abstimmung gespeichert ist.
 */
export function DisplayNameDialog({
  pollToken,
  voteVisibility,
}: {
  pollToken: string;
  /** 016/FR-004: vor der ersten Stimme sagen, ob andere sie sehen. */
  voteVisibility: VoteVisibility;
}) {
  const action = setDisplayNameAction.bind(null, pollToken);
  const [state, formAction, isPending] = useActionState(action, initialState);
  const t = useMessages();
  const n = t.nameDialog;

  // Wie im Erstellen-Formular: bei einer Fehlermeldung bleibt der Name stehen.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <div className="mt-3 rounded-md bg-soft px-3.5 py-3 ring-1 ring-rule">
      <Label htmlFor="displayName">{n.label}</Label>
      <p className="text-xs text-inkmute">
        {voteVisibility === "open" ? n.introOpen : n.introSecret}
      </p>
      <form action={formAction} onSubmit={handleSubmit} className="mt-2 flex flex-wrap gap-2">
        <Input
          id="displayName"
          name="displayName"
          placeholder={n.placeholder}
          maxLength={MAX_DISPLAY_NAME_LENGTH}
          required
          className="min-w-0 flex-1 basis-40"
        />
        <Button type="submit" disabled={isPending} className="shrink-0">
          {n.submit}
        </Button>
      </form>
      {state.error === "NAME_REQUIRED" && (
        <p role="alert" className="mt-1 text-sm font-medium text-red-600">
          {n.nameRequired}
        </p>
      )}
      {state.error === "BLOCKED" && (
        <p role="alert" className="mt-1 text-sm font-medium text-red-600">
          {t.pollEnd.BLOCKED}
        </p>
      )}
      {state.error === "POLL_ENDED" && (
        <p role="alert" className="mt-1 text-sm font-medium text-red-600">
          {t.pollEnd.POLL_ENDED}
        </p>
      )}
      {state.error === "RATE_LIMITED" && (
        <p role="alert" className="mt-1 text-sm font-medium text-red-600">
          {t.rateLimit.write}
        </p>
      )}
      {/* 003/FR-014: Information bei der Erhebung (Art. 13 DSGVO) */}
      <p className="mt-2 text-xs text-inkmute">
        {n.privacy} {t.legal.aiProviderNotice}{" "}
        <PrivacyLink />
      </p>
    </div>
  );
}
