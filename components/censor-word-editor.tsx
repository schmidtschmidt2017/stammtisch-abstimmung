"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMessages } from "@/components/i18n-provider";
import type { CensorWordEntry } from "@/lib/censor-words";
import type { Messages } from "@/lib/i18n/messages";

export interface WordEditorState {
  ok?: true;
  error?:
    | "WORD_TOO_SHORT"
    | "WORD_TOO_LONG"
    | "WORD_EXISTS"
    | "TOO_MANY_WORDS"
    | "FORBIDDEN"
    | "NOT_FOUND"
    | "RATE_LIMITED"
    | "UNKNOWN";
}

function errorMessages(t: Messages): Record<NonNullable<WordEditorState["error"]>, string> {
  return {
    WORD_TOO_SHORT: t.words.WORD_TOO_SHORT,
    WORD_TOO_LONG: t.words.WORD_TOO_LONG,
    WORD_EXISTS: t.words.WORD_EXISTS,
    TOO_MANY_WORDS: t.words.TOO_MANY_WORDS,
    FORBIDDEN: t.words.FORBIDDEN,
    NOT_FOUND: t.common.pollGone,
    RATE_LIMITED: t.rateLimit.write,
    UNKNOWN: t.common.saveFailed,
  };
}

/**
 * 008: Filterwoerter ergaenzen und entfernen - fuer den Organisator (eigene
 * Abstimmung) und den Betreiber (Grundliste). Welche Aktion, bestimmt der
 * Aufrufer.
 */
export function CensorWordEditor({
  action,
  words,
  title,
  hint,
  headingLevel = 2,
}: {
  action: (state: WordEditorState, formData: FormData) => Promise<WordEditorState>;
  words: CensorWordEntry[];
  title: string;
  hint: string;
  /** 020: im Organisator-Bereich steht der Editor unter einer h3 (Schritt). */
  headingLevel?: 2 | 4;
}) {
  const [state, formAction, isPending] = useActionState(action, {} as WordEditorState);
  const t = useMessages();

  return (
    <div>
      {headingLevel === 4 ? (
        <h4 className="text-sm font-bold text-ink">{title}</h4>
      ) : (
        <h2 className="text-sm font-bold text-ink">{title}</h2>
      )}
      <p className="mt-1 text-xs text-inkmute">{hint}</p>
      {words.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {words.map((entry) => (
            <li key={entry.id}>
              <form action={formAction} className="inline-flex">
                <input type="hidden" name="wordId" value={entry.id} />
                <button
                  type="submit"
                  name="mode"
                  value="remove"
                  disabled={isPending}
                  aria-label={t.words.removeWord(entry.word)}
                  className="inline-flex items-center gap-1 rounded-full bg-soft px-2.5 py-1 text-xs text-ink ring-1 ring-rule hover:ring-red-700 disabled:opacity-60"
                >
                  <span className="break-all">{entry.word}</span>
                  <span aria-hidden className="font-bold text-red-700">
                    ×
                  </span>
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
      <form action={formAction} className="mt-2 flex flex-wrap gap-2">
        <Input
          name="word"
          placeholder={t.words.placeholder}
          aria-label={t.words.label}
          maxLength={40}
          className="min-w-0 flex-1 basis-40"
        />
        <Button type="submit" name="mode" value="add" disabled={isPending} className="shrink-0">
          {t.common.add}
        </Button>
      </form>
      {state.error && (
        <p role="alert" className="mt-2 text-sm font-medium text-red-600">
          {errorMessages(t)[state.error]}
        </p>
      )}
    </div>
  );
}
