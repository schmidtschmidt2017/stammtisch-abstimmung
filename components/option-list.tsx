"use client";

import { useActionState } from "react";

import { saveVotesAction, type PollOption, type SaveVotesState } from "@/app/poll/[token]/actions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

const initialState: SaveVotesState = {};

/**
 * US-B3 (Optionen sehen), US-D1/US-D2 (Mehrfachauswahl + Stimme aendern),
 * US-E1 (Ranking absteigend nach Stimmenzahl - Optionen kommen bereits
 * sortiert aus getPoll).
 */
export function OptionList({
  pollToken,
  options,
}: {
  pollToken: string;
  options: PollOption[];
}) {
  const action = saveVotesAction.bind(null, pollToken);
  const [state, formAction, isPending] = useActionState(action, initialState);

  const totalVotes = options.reduce((sum, option) => sum + option.voteCount, 0);
  const maxVotes = Math.max(1, ...options.map((option) => option.voteCount));

  // Checkbox nutzt defaultChecked (unkontrolliert) und wuerde bei einem
  // Server-Re-Render mit geaenderten votedByMe-Werten sonst nicht neu
  // initialisiert. Der Key erzwingt einen Remount genau dann, wenn sich
  // die eigenen Stimmen tatsaechlich geaendert haben. Nur die eigenen
  // Stimmen gehen in den Key ein - kommt eine neue Option dazu, bleiben
  // noch nicht gespeicherte Haekchen erhalten.
  const votesKey = options
    .filter((option) => option.votedByMe)
    .map((option) => option.id)
    .sort()
    .join("|");

  return (
    <form key={votesKey} action={formAction} className="mt-4 space-y-3">
      {options.map((option) => {
        const barWidth = Math.round((option.voteCount / maxVotes) * 100);
        return (
          <label
            key={option.id}
            className="block rounded-md bg-soft p-3 ring-1 ring-rule transition hover:ring-accent"
          >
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
                <Checkbox
                  name="optionIds"
                  value={option.id}
                  defaultChecked={option.votedByMe}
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
        );
      })}

      <p className="text-xs text-inkmute">
        Ranking · absteigend nach Stimmen · {totalVotes} Stimme
        {totalVotes === 1 ? "" : "n"} gesamt
      </p>

      <Button type="submit" size="lg" disabled={isPending}>
        {isPending ? "Wird gespeichert…" : "Stimmen speichern"}
      </Button>

      {state.error === "NAME_REQUIRED" && (
        <p role="alert" className="text-sm font-medium text-red-600">
          Bitte setze zuerst deinen Namen.
        </p>
      )}
      {state.error === "UNKNOWN" && (
        <p role="alert" className="text-sm font-medium text-red-600">
          Speichern fehlgeschlagen. Bitte versuche es erneut.
        </p>
      )}
    </form>
  );
}
