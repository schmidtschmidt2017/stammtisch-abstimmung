"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";

import { createPoll, type CreatePollState } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PrivacyLink } from "@/components/privacy-link";
import { RETENTION_MONTHS } from "@/lib/legal";
import { RATE_LIMIT_MESSAGES } from "@/lib/limits";
import { POLL_END_MESSAGES } from "@/lib/poll-end";
import { DEFAULT_SITE_TITLE, MAX_SITE_TITLE_LENGTH, SITE_TITLE_MESSAGES } from "@/lib/branding";

const ERROR_MESSAGES: Record<
  NonNullable<CreatePollState["error"]>,
  string
> = {
  TITLE_REQUIRED: "Bitte gib einen Titel mit 3–120 Zeichen ein.",
  OPTIONS_REQUIRED: "Bitte gib mindestens 2 Optionen ein.",
  RATE_LIMITED: RATE_LIMIT_MESSAGES.poll_create,
  END_INVALID: POLL_END_MESSAGES.END_INVALID,
  END_IN_PAST: POLL_END_MESSAGES.END_IN_PAST,
  END_TOO_FAR: POLL_END_MESSAGES.END_TOO_FAR,
  SITE_TITLE_TOO_LONG: SITE_TITLE_MESSAGES.SITE_TITLE_TOO_LONG,
  UNKNOWN: "Etwas ist schiefgelaufen. Bitte versuche es erneut.",
};

const initialState: CreatePollState = {};

export function PollForm() {
  const [state, formAction, isPending] = useActionState(
    createPoll,
    initialState,
  );
  const [optionCount, setOptionCount] = useState(2);

  // Per onSubmit statt nur <form action>: sonst leert React 19 das Formular
  // auch bei einer Fehlermeldung (z. B. der Bremse, 005/FR-008). Das
  // action-Attribut bleibt fuer das Absenden vor der Hydration.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <form action={formAction} onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="title">Titel der Abstimmung</Label>
        <Input
          id="title"
          name="title"
          placeholder="Wohin geht der nächste Ausflug?"
          minLength={3}
          maxLength={120}
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="displayName">Dein Name (als Organisator)</Label>
        <Input
          id="displayName"
          name="displayName"
          placeholder="Dein Name"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="siteTitle">Überschrift der Seite (optional)</Label>
        <Input
          id="siteTitle"
          name="siteTitle"
          placeholder={DEFAULT_SITE_TITLE}
          maxLength={MAX_SITE_TITLE_LENGTH}
        />
        <p className="text-xs text-inkmute">
          Steht oben in der Kopfzeile und im Browser-Tab. Leer lassen = „{DEFAULT_SITE_TITLE}“.
          Das Logo kannst du danach im Organisator-Bereich austauschen.
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="endsAt">Ende der Abstimmung (optional)</Label>
        <Input id="endsAt" name="endsAt" type="datetime-local" className="min-w-0" />
        <p className="text-xs text-inkmute">
          Deutsche Zeit. Danach kann niemand mehr abstimmen oder etwas
          eintragen, das Ergebnis bleibt sichtbar. Leer lassen = kein Ende.
        </p>
      </div>

      {/* 016/FR-001: offen ist vorausgewaehlt */}
      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium text-ink">Wer sieht, wofür abgestimmt wurde?</legend>
        <label className="flex items-start gap-2 text-sm text-ink">
          <input type="radio" name="voteVisibility" value="open" defaultChecked className="mt-1 accent-accent" />
          <span>
            <b>Offen</b> – bei jedem Vorschlag steht, wer dafür gestimmt hat.
          </span>
        </label>
        <label className="flex items-start gap-2 text-sm text-ink">
          <input type="radio" name="voteVisibility" value="secret" className="mt-1 accent-accent" />
          <span>
            <b>Geheim</b> – alle sehen nur die Anzahl der Stimmen.
          </span>
        </label>
        <p className="text-xs text-inkmute">
          Im Organisator-Bereich änderbar, bis die erste Stimme abgegeben ist.
        </p>
      </fieldset>

      <div className="space-y-1.5">
        <Label>Startoptionen</Label>
        {Array.from({ length: optionCount }).map((_, index) => (
          <Input
            key={index}
            name="options"
            placeholder={`Option ${index + 1}`}
            // Browser prueft die 2 Pflicht-Optionen schon vor dem Absenden.
            required={index < 2}
            className="mt-1.5"
          />
        ))}
        <button
          type="button"
          onClick={() => setOptionCount((count) => count + 1)}
          className="mt-1 text-sm font-medium text-accent hover:text-accent-strong"
        >
          + weitere Option
        </button>
      </div>

      {state.error && (
        <p role="alert" className="text-sm font-medium text-red-600">
          {ERROR_MESSAGES[state.error]}
        </p>
      )}

      {/* 003/FR-015: Information bei der Erhebung (Art. 13 DSGVO) */}
      <p className="text-xs text-inkmute">
        Titel, Überschrift, Optionen und dein Name werden gespeichert und sind für alle mit
        dem Link sichtbar. Die Abstimmung wird nach {RETENTION_MONTHS} Monaten
        automatisch gelöscht. <PrivacyLink />
      </p>

      <Button type="submit" size="lg" disabled={isPending}>
        {isPending ? "Wird erstellt…" : "Erstellen"}
      </Button>
    </form>
  );
}
