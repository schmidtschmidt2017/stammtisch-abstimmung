"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { POLL_NOT_FOUND_MESSAGE } from "@/lib/access-rules";
import { RATE_LIMIT_MESSAGES } from "@/lib/limits";
import type { CensorWordEntry } from "@/lib/censor-words";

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

const ERROR_MESSAGES: Record<NonNullable<WordEditorState["error"]>, string> = {
  WORD_TOO_SHORT: "Das Wort muss mindestens 2 Zeichen haben.",
  WORD_TOO_LONG: "Das Wort darf höchstens 40 Zeichen haben.",
  WORD_EXISTS: "Das Wort steht schon auf der Liste.",
  TOO_MANY_WORDS: "Es sind schon 50 eigene Wörter eingetragen.",
  FORBIDDEN: "Keine Berechtigung.",
  NOT_FOUND: POLL_NOT_FOUND_MESSAGE,
  RATE_LIMITED: RATE_LIMIT_MESSAGES.write,
  UNKNOWN: "Speichern fehlgeschlagen. Bitte versuche es erneut.",
};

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
}: {
  action: (state: WordEditorState, formData: FormData) => Promise<WordEditorState>;
  words: CensorWordEntry[];
  title: string;
  hint: string;
}) {
  const [state, formAction, isPending] = useActionState(action, {} as WordEditorState);

  return (
    <div>
      <h2 className="text-sm font-bold text-ink">{title}</h2>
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
                  aria-label={`${entry.word} entfernen`}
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
          placeholder="Wort hinzufügen"
          aria-label="Filterwort"
          maxLength={40}
          className="min-w-0 flex-1 basis-40"
        />
        <Button type="submit" name="mode" value="add" disabled={isPending} className="shrink-0">
          Hinzufügen
        </Button>
      </form>
      {state.error && (
        <p role="alert" className="mt-2 text-sm font-medium text-red-600">
          {ERROR_MESSAGES[state.error]}
        </p>
      )}
    </div>
  );
}
