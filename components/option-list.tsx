"use client";

import { startTransition, useActionState, type FormEvent } from "react";

import { saveVotesAction, type PollOption, type SaveVotesState } from "@/app/poll/[token]/actions";
import { ArgumentPanel } from "@/components/argument-panel";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useIsEnded } from "@/components/poll-status";
import { RATE_LIMIT_MESSAGES } from "@/lib/limits";
import { POLL_END_MESSAGES } from "@/lib/poll-end";

const initialState: SaveVotesState = {};

const VOTES_FORM_ID = "votes-form";

/**
 * US-B3 (Optionen sehen), US-D1/US-D2 (Mehrfachauswahl + Stimme aendern),
 * US-E1 (Ranking absteigend nach Stimmenzahl - Optionen kommen bereits
 * sortiert aus getPoll), 002 (Argumente je Option), 004 (Argument-Limits
 * fuer Mitglieder).
 *
 * Die Options-Karten liegen ausserhalb des Stimm-Formulars; die Checkboxen
 * gehoeren per form-Attribut dazu. So kann ein Klick oder Enter im
 * Argumentbereich nie ein Haekchen umschalten oder "Stimmen speichern"
 * ausloesen (002/FR-020).
 */
export function OptionList({
  pollToken,
  options,
  limitsApply,
}: {
  pollToken: string;
  options: PollOption[];
  limitsApply: boolean;
}) {
  const action = saveVotesAction.bind(null, pollToken);
  const [state, formAction, isPending] = useActionState(action, initialState);
  // 006: nach dem Ende keine Stimmen mehr - live gesperrt (FR-006).
  const ended = useIsEnded();

  // Kein <form action>: React 19 ruft danach form.reset() auf. Das setzt die
  // versteckten Radix-Inputs (form="votes-form") zurueck, nicht aber die
  // sichtbaren Haekchen - Radix hoert nur auf "reset" des Formulars, in dem
  // sein Button liegt, und der liegt jetzt ausserhalb. Anzeige und gesendete
  // Auswahl koennten sonst auseinanderlaufen (z.B. nach einem Fehler).
  // new FormData(form) enthaelt auch die per form-Attribut zugeordneten
  // Checkboxen.
  function handleVotesSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  const totalVotes = options.reduce((sum, option) => sum + option.voteCount, 0);
  const maxVotes = Math.max(1, ...options.map((option) => option.voteCount));

  return (
    <div className="mt-4 space-y-3">
      {options.map((option) => {
        const barWidth = Math.round((option.voteCount / maxVotes) * 100);
        return (
          // Stabiler Key: beim Umsortieren verschiebt React die Karte, statt
          // sie neu zu erzeugen - Auf/Zu-Zustand und Entwurf im
          // Argumentbereich bleiben erhalten (002/FR-002).
          <div
            key={option.id}
            className="rounded-md bg-soft p-3 ring-1 ring-rule transition has-[>label:hover]:ring-accent"
          >
            <label className="block cursor-pointer">
              <div className="flex items-start justify-between gap-3">
                {/* min-w-0 + break-words: lange Links/Woerter umbrechen statt
                    Checkbox und Seite seitlich aus dem Bild zu schieben */}
                <div className="min-w-0 break-words">
                  <span className="text-sm font-medium text-ink">
                    {option.text}
                  </span>
                  <span className="block text-xs text-inkmute">
                    von {option.createdByName}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="text-sm font-bold text-ink">
                    {option.voteCount}
                  </span>
                  {/* defaultChecked ist unkontrolliert: der Key baut die
                      Checkbox genau dann neu auf, wenn sich die gespeicherte
                      eigene Stimme dieser Option geaendert hat - noch nicht
                      gespeicherte Haekchen anderer Optionen bleiben erhalten. */}
                  <Checkbox
                    key={`${option.id}:${option.votedByMe}`}
                    form={VOTES_FORM_ID}
                    name="optionIds"
                    value={option.id}
                    defaultChecked={option.votedByMe}
                    disabled={ended}
                  />
                </div>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-rule">
                <div
                  className="h-full rounded-full bg-accent"
                  style={{ width: `${barWidth}%` }}
                />
              </div>
            </label>

            <ArgumentPanel
              pollToken={pollToken}
              optionId={option.id}
              arguments={option.arguments}
              limitsApply={limitsApply}
            />
          </div>
        );
      })}

      <form id={VOTES_FORM_ID} onSubmit={handleVotesSubmit} className="space-y-3">
        <p className="text-xs text-inkmute">
          Ranking · absteigend nach Stimmen · {totalVotes} Stimme
          {totalVotes === 1 ? "" : "n"} gesamt
        </p>

        {!ended && (
          <Button type="submit" size="lg" disabled={isPending}>
            {isPending ? "Wird gespeichert…" : "Stimmen speichern"}
          </Button>
        )}

        {state.error === "POLL_ENDED" && (
          <p role="alert" className="text-sm font-medium text-red-600">
            {POLL_END_MESSAGES.POLL_ENDED}
          </p>
        )}

        {state.error === "NAME_REQUIRED" && (
          <p role="alert" className="text-sm font-medium text-red-600">
            Bitte setze zuerst deinen Namen.
          </p>
        )}
        {state.error === "RATE_LIMITED" && (
          <p role="alert" className="text-sm font-medium text-red-600">
            {RATE_LIMIT_MESSAGES.write}
          </p>
        )}
        {state.error === "UNKNOWN" && (
          <p role="alert" className="text-sm font-medium text-red-600">
            Speichern fehlgeschlagen. Bitte versuche es erneut.
          </p>
        )}
      </form>
    </div>
  );
}
