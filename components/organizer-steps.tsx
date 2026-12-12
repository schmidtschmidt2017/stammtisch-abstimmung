"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useMessages } from "@/components/i18n-provider";
import {
  nextOrganizerStep,
  organizerStepIndex,
  organizerStepStorageKey,
  ORGANIZER_STEPS,
  previousOrganizerStep,
  readOrganizerStep,
  type OrganizerStepId,
} from "@/lib/organizer-steps";
import { cn } from "@/lib/utils";

/*
 * 020: Organisator-Bereich in Schritten (specs/020-verwaltung-in-schritten).
 * Alle Schritte bleiben im DOM (hidden) - halb ausgefuellte Felder ueberleben
 * den Wechsel und das automatische Neuladen. Jeder Schritt ist frei waehlbar.
 */

export function organizerStepHeadingId(step: OrganizerStepId): string {
  return `verwaltung-${step}`;
}

export function OrganizerSteps({
  pollToken,
  panels,
}: {
  pollToken: string;
  panels: Record<OrganizerStepId, ReactNode>;
}) {
  const t = useMessages();
  const steps = t.organizer.steps;
  const [current, setCurrent] = useState<OrganizerStepId>(ORGANIZER_STEPS[0]);
  const moved = useRef(false);

  // Nach Neuladen oder Speichern im selben Tab wieder im zuletzt offenen Schritt.
  useEffect(() => {
    try {
      const stored = readOrganizerStep(sessionStorage.getItem(organizerStepStorageKey(pollToken)));
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage gibt es erst im Browser
      setCurrent(stored);
    } catch {
      // ohne sessionStorage beginnt die Verwaltung bei Schritt 1
    }
  }, [pollToken]);

  useEffect(() => {
    if (!moved.current) return;
    document.getElementById(organizerStepHeadingId(current))?.focus();
  }, [current]);

  function select(step: OrganizerStepId) {
    moved.current = true;
    setCurrent(step);
    try {
      sessionStorage.setItem(organizerStepStorageKey(pollToken), step);
    } catch {
      // nur Komfort
    }
  }

  const index = organizerStepIndex(current);
  const previous = previousOrganizerStep(current);
  const next = nextOrganizerStep(current);

  return (
    <div className="mt-3">
      <nav aria-label={steps.label}>
        <ol className="flex items-start gap-1">
          {ORGANIZER_STEPS.map((step, stepIndex) => {
            const isCurrent = step === current;
            return (
              <li key={step} className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => select(step)}
                  aria-current={isCurrent ? "step" : undefined}
                  className="group flex w-full flex-col items-center gap-1 rounded-md py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex size-8 items-center justify-center rounded-full text-sm font-bold ring-1 transition",
                      isCurrent
                        ? "bg-accent text-on-accent ring-accent"
                        : "bg-paper text-inkmute ring-rule group-hover:ring-accent",
                    )}
                  >
                    {stepIndex + 1}
                  </span>
                  <span
                    className={cn(
                      "sr-only text-xs sm:not-sr-only sm:max-w-full sm:truncate",
                      isCurrent ? "font-bold text-ink" : "text-inkmute group-hover:text-ink",
                    )}
                  >
                    <span className="sr-only">{t.wizard.stepNumber(stepIndex + 1)}</span>
                    {steps[step].name}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="mt-2 text-xs text-inkmute">
          {t.wizard.stepOf(index + 1, ORGANIZER_STEPS.length)}
          <span className="sm:hidden">
            : <b className="text-ink">{steps[current].name}</b>
          </span>
        </p>
        <div aria-hidden="true" className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-rule">
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-300"
            style={{ width: `${((index + 1) / ORGANIZER_STEPS.length) * 100}%` }}
          />
        </div>
      </nav>

      {ORGANIZER_STEPS.map((step, stepIndex) => (
        <section
          key={step}
          hidden={step !== current}
          aria-labelledby={organizerStepHeadingId(step)}
          className="mt-4"
        >
          <h3
            id={organizerStepHeadingId(step)}
            tabIndex={-1}
            className="text-base font-bold text-ink focus:outline-none"
          >
            <span className="sr-only">{t.wizard.stepOf(stepIndex + 1, ORGANIZER_STEPS.length)}: </span>
            {steps[step].name}
          </h3>
          <p className="mt-0.5 text-sm text-inkmute">{steps[step].description}</p>
          {panels[step]}
        </section>
      ))}

      <div className="mt-4 flex gap-2 border-t border-rule pt-3">
        {previous && (
          <Button type="button" variant="outline" onClick={() => select(previous)} className="gap-1 pl-3">
            <ChevronLeft className="size-4" aria-hidden="true" />
            {t.wizard.back}
          </Button>
        )}
        {next && (
          <Button type="button" variant="outline" onClick={() => select(next)} className="ml-auto gap-1 pr-3">
            {t.wizard.forward}: {steps[next].name}
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
        )}
      </div>
    </div>
  );
}
