"use client";

import { useActionState, useId, useState } from "react";

import { askHelpAction, type HelpActionState } from "@/app/poll/[token]/help-actions";
import { PrivacyLink } from "@/components/privacy-link";
import { Button } from "@/components/ui/button";
import { useLocale, useMessages } from "@/components/i18n-provider";
import { HELP_MAX_QUESTION_LENGTH } from "@/lib/help/messages";

const initialState: HelpActionState = {};

/**
 * 015: "Hilfe fragen" im Organisator-Bereich (contracts/help-action.md).
 * Nur dem Organisator gerendert (OrganizerBox). Antworten stuetzen sich auf
 * Produkthandbuch und Datenschutzerklaerung; die Quellen setzt der Server.
 */
export function HelpBox({ pollToken, hasKey }: { pollToken: string; hasKey: boolean }) {
  // Der vorherige Zustand bleibt im Browser; an den Server geht nur das Formular.
  const [state, formAction, isPending] = useActionState(
    // 018/FR-009: Antwort in der Sprache, die beim Fragen eingestellt ist.
    (_previous: HelpActionState, formData: FormData) => askHelpAction(pollToken, formData),
    initialState,
  );
  const [question, setQuestion] = useState("");
  const locale = useLocale();
  const t = useMessages().help;
  const ids = { input: useId(), hint: useId(), counter: useId(), error: useId() };

  // Nach einer Antwort das Feld leeren; bei einem Fehler bleibt die Frage stehen.
  const [handled, setHandled] = useState(state);
  if (handled !== state) {
    setHandled(state);
    if (state.answer) setQuestion("");
  }

  const errorText = state.error ? t.errors[state.error] : null;

  return (
    <section aria-labelledby={`${ids.input}-heading`} className="mt-4 border-t border-rule pt-3">
      <h4 id={`${ids.input}-heading`} className="text-sm font-bold text-ink">
        {t.heading}
      </h4>
      {!hasKey ? (
        <p className="mt-1 text-xs text-inkmute">{t.errors.NO_KEY}</p>
      ) : (
        <form action={formAction} className="mt-1">
          <p id={ids.hint} className="text-xs text-inkmute">
            {t.intro} {t.privacyNotice} <PrivacyLink />
          </p>
          <label htmlFor={ids.input} className="mt-2 block text-xs font-medium text-ink">
            {t.questionLabel}
          </label>
          <textarea
            id={ids.input}
            name="question"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            maxLength={HELP_MAX_QUESTION_LENGTH}
            rows={3}
            aria-describedby={errorText ? `${ids.hint} ${ids.counter} ${ids.error}` : `${ids.hint} ${ids.counter}`}
            aria-invalid={Boolean(errorText) || undefined}
            className="mt-1 w-full min-w-0 rounded-md border-0 bg-paper px-3.5 py-2.5 text-base text-ink shadow-inner ring-1 ring-rule placeholder:text-inkmute focus:outline-none focus:ring-2 focus:ring-accent"
            placeholder={t.placeholder}
          />
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
            <span id={ids.counter} className="text-xs text-inkmute">
              {question.length}/{HELP_MAX_QUESTION_LENGTH}
            </span>
            <Button type="submit" disabled={isPending} className="h-auto min-h-10 max-w-full whitespace-normal py-2">
              {t.ask}
            </Button>
          </div>

          {isPending && (
            <p role="status" className="mt-2 text-sm text-inkmute">
              {t.wait}
            </p>
          )}
          {!isPending && errorText && (
            <p id={ids.error} role="alert" className="mt-2 text-sm font-medium text-red-600">
              {errorText}
            </p>
          )}
          {!isPending && state.answer && (
            <div className="mt-3 rounded-md bg-soft p-3 text-sm text-ink ring-1 ring-rule" data-help-answer>
              {state.question && <p className="text-xs text-inkmute">{t.yourQuestion(state.question)}</p>}
              {state.answer.kind === "answered" ? (
                <>
                  <p className="mt-1 whitespace-pre-line">{state.answer.text}</p>
                  <p className="mt-2 text-xs font-bold text-ink">{t.sources}</p>
                  <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs text-inkmute">
                    {state.answer.sources.map((source) => (
                      <li key={`${source.doc}-${source.heading}`}>
                        {source.link ? (
                          <a href={source.link} target="_blank" rel="noopener noreferrer" className="underline hover:text-ink">
                            {t.docTitles[source.doc]} · {source.heading}
                          </a>
                        ) : (
                          <>
                            {t.docTitles[source.doc]} · {source.heading}
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                  {locale !== "de" && <p className="mt-1 text-xs text-inkmute">{t.sourcesInGerman}</p>}
                  <p className="mt-2 text-xs text-inkmute">{t.aiLabel}</p>
                </>
              ) : (
                <p className="mt-1">{t.refusal}</p>
              )}
            </div>
          )}
        </form>
      )}
    </section>
  );
}
