"use client";

import { useState, useTransition } from "react";

import { requestAiSummaryAction } from "@/app/poll/[token]/ai-summary-actions";
import { Button } from "@/components/ui/button";
import {
  AI_SUMMARY_DISCLAIMER,
  AI_SUMMARY_MESSAGES,
  AI_SUMMARY_WAIT_HINT,
  SUMMARY_CATEGORY_LABELS,
  type AiSummary,
} from "@/lib/ai-summary";

/**
 * 013: Button "KI-Zusammenfassung" fuer alle Teilnehmer. Der Text erscheint
 * nur bei dem, der geklickt hat, und wird nicht gespeichert.
 */
export function AiSummaryButton({ pollToken }: { pollToken: string }) {
  const [isPending, startTransition] = useTransition();
  const [summary, setSummary] = useState<AiSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  function request() {
    setError(null);
    startTransition(async () => {
      // 014/FR-012: auch ein Abbruch der Funktion (Timeout, Netz) darf die
      // Seite nicht in die Fehlerseite schicken.
      try {
        const result = await requestAiSummaryAction(pollToken);
        if (result.ok) {
          setSummary(result.summary);
        } else {
          setError(AI_SUMMARY_MESSAGES[result.error]);
        }
      } catch {
        setError(AI_SUMMARY_MESSAGES.UNAVAILABLE);
      }
    });
  }

  return (
    <section aria-labelledby="ai-summary-heading" className="mt-4 rounded-md bg-soft p-3 ring-1 ring-rule">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="ai-summary-heading" className="text-sm font-bold text-ink">
          KI-Zusammenfassung
        </h2>
        {/* Darf umbrechen: bei grosser Schrift sonst breiter als schmale Handys. */}
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          onClick={request}
          className="h-auto min-h-10 max-w-full whitespace-normal py-2 text-center"
        >
          {isPending ? "KI schreibt…" : summary ? "Neu zusammenfassen" : "✨ Zusammenfassen lassen"}
        </Button>
      </div>
      {!summary && !isPending && !error && (
        <p className="mt-1 text-xs text-inkmute">
          Eine KI fasst alle Vorschläge, Stimmen und Argumente in ein paar Sätzen zusammen.
        </p>
      )}
      {isPending && (
        <p role="status" className="mt-2 text-sm text-inkmute">
          {AI_SUMMARY_WAIT_HINT}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-red-600">
          {error}
        </p>
      )}
      {summary && (
        <div data-ai-summary className="mt-2">
          <p className="inline-block rounded-full bg-paper px-2 py-0.5 text-xs font-bold text-accent-strong ring-1 ring-rule">
            {SUMMARY_CATEGORY_LABELS[summary.category]}
          </p>
          <p className="mt-2 whitespace-pre-line break-words text-sm text-ink">{summary.summary}</p>
          <p className="mt-2 text-xs text-inkmute">
            {AI_SUMMARY_DISCLAIMER}
          </p>
        </div>
      )}
    </section>
  );
}
