"use client";

import { useRouter } from "next/navigation";
import { startTransition, useActionState, useState, type FormEvent } from "react";

import { saveVotesAction, type PollOption, type SaveVotesState } from "@/app/poll/[token]/actions";
import { ArgumentPanel } from "@/components/argument-panel";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useIsReadOnly } from "@/components/poll-status";
import { blockAuthorAction, deleteOptionAction } from "@/app/poll/[token]/moderation-actions";
import { cn } from "@/lib/utils";
import { RATE_LIMIT_MESSAGES } from "@/lib/limits";
import { POLL_END_MESSAGES } from "@/lib/poll-end";
import { VOTE_VISIBILITY_NOTICE, type VoteVisibility } from "@/lib/vote-visibility";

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
  isOrganizer = false,
  voteVisibility,
}: {
  pollToken: string;
  options: PollOption[];
  limitsApply: boolean;
  /** 009: Loeschen und Sperren anbieten. */
  isOrganizer?: boolean;
  /** 016/FR-004: Hinweis offen/geheim ueber der Liste. */
  voteVisibility: VoteVisibility;
}) {
  const router = useRouter();
  const [moderationNotice, setModerationNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function moderate(optionId: string, kind: "delete" | "block") {
    const question =
      kind === "delete"
        ? "Diesen Vorschlag wirklich löschen? Seine Stimmen und Argumente gehen dabei verloren."
        : "Verfasser dieses Vorschlags sperren? Die Person kann dann nichts mehr eintragen.";
    if (!window.confirm(question)) {
      return;
    }
    setBusyId(optionId);
    setModerationNotice(null);
    try {
      const result =
        kind === "delete"
          ? await deleteOptionAction(pollToken, { optionId })
          : await blockAuthorAction(pollToken, { kind: "option", id: optionId });
      if ("error" in result) {
        setModerationNotice(
          result.error === "CANNOT_BLOCK"
            ? "Diesen Verfasser kannst du nicht sperren."
            : "Das hat nicht geklappt. Bitte versuche es erneut.",
        );
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  const action = saveVotesAction.bind(null, pollToken);
  const [state, formAction, isPending] = useActionState(action, initialState);
  // 006: nach dem Ende keine Stimmen mehr - live gesperrt (FR-006).
  const ended = useIsReadOnly();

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
      <p className="text-xs font-medium text-inkmute">{VOTE_VISIBILITY_NOTICE[voteVisibility]}</p>
      {options.map((option) => {
        const barWidth = Math.round((option.voteCount / maxVotes) * 100);
        return (
          // Stabiler Key: beim Umsortieren verschiebt React die Karte, statt
          // sie neu zu erzeugen - Auf/Zu-Zustand und Entwurf im
          // Argumentbereich bleiben erhalten (002/FR-002).
          <div
            key={option.id}
            className={cn(
              "rounded-md p-3 ring-1 ring-rule transition has-[>label:hover]:ring-accent",
              // 009/FR-006: eigener Vorschlag leicht hervorgehoben
              option.isMine ? "bg-mine" : "bg-soft",
            )}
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
                    {option.isMine && " (du)"}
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
              {/* 016/FR-002: offene Abstimmung - wer dafuer gestimmt hat */}
              {option.voters && option.voters.length > 0 && (
                <p className="mt-1.5 break-words text-xs text-inkmute">
                  Gestimmt: {option.voters.join(", ")}
                </p>
              )}
            </label>

            {isOrganizer && (
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                <button
                  type="button"
                  onClick={() => void moderate(option.id, "delete")}
                  disabled={busyId === option.id}
                  className="font-medium text-inkmute underline hover:text-red-700 disabled:opacity-60"
                >
                  Vorschlag löschen
                </button>
                {option.canBlock && (
                  <button
                    type="button"
                    onClick={() => void moderate(option.id, "block")}
                    disabled={busyId === option.id}
                    className="font-medium text-inkmute underline hover:text-red-700 disabled:opacity-60"
                  >
                    Verfasser sperren
                  </button>
                )}
              </div>
            )}

            <ArgumentPanel
              pollToken={pollToken}
              optionId={option.id}
              arguments={option.arguments}
              limitsApply={limitsApply}
              isOrganizer={isOrganizer}
            />
          </div>
        );
      })}

      {moderationNotice && (
        <p role="alert" className="text-sm font-medium text-red-600">
          {moderationNotice}
        </p>
      )}

      <form id={VOTES_FORM_ID} onSubmit={handleVotesSubmit} className="space-y-3">
        <p className="text-xs text-inkmute">
          Ranking · absteigend nach Stimmen · {totalVotes} Stimme
          {totalVotes === 1 ? "" : "n"} gesamt · aktualisiert sich automatisch
        </p>

        {!ended && (
          <Button type="submit" size="lg" disabled={isPending}>
            {isPending ? "Wird gespeichert…" : "Stimmen speichern"}
          </Button>
        )}

        {state.error === "BLOCKED" && (
          <p role="alert" className="text-sm font-medium text-red-600">
            {POLL_END_MESSAGES.BLOCKED}
          </p>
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
