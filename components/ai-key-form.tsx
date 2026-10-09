"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";

import { setAiKeyAction, type AiKeyActionState } from "@/app/poll/[token]/ai-key-actions";
import { PrivacyLink } from "@/components/privacy-link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AI_KEY_FORM_MESSAGES, AI_KEY_REVOKED_NOTICE, formatAiKeyStatusLine, type AiKeyView } from "@/lib/ai-key-flow";

const initialState: AiKeyActionState = {};

/** Buttons duerfen bei grosser Schrift umbrechen (siehe 013). */
const WRAP = "h-auto min-h-10 max-w-full whitespace-normal py-2 text-center";

/**
 * 014: eigener OpenAI-Schluessel des Organisators fuer den Fallback der
 * KI-Zusammenfassung. Nur dem Organisator gerendert; der Key kommt nie zurueck
 * in den Browser - angezeigt werden nur Hinweis (letzte 4 Zeichen) und Status.
 */
export function AiKeyForm({
  pollToken,
  aiKey,
  revokedNotice = false,
}: {
  pollToken: string;
  aiKey: AiKeyView | null;
  revokedNotice?: boolean;
}) {
  const action = setAiKeyAction.bind(null, pollToken);
  const [state, formAction, isPending] = useActionState(action, initialState);
  // "Ersetzen" gilt fuer den Stand, in dem geklickt wurde; nach erfolgreichem
  // Speichern schliesst sich das Feld von selbst, nach einem Fehler bleibt es.
  const [replacingFrom, setReplacingFrom] = useState<AiKeyActionState | null>(null);
  const replacing = replacingFrom !== null && (replacingFrom === state || Boolean(state.error));
  const inputRef = useRef<HTMLInputElement>(null);
  const ids = { input: useId(), hint: useId(), error: useId(), region: useId() };
  const showInput = !aiKey || replacing;

  useEffect(() => {
    if (replacing) inputRef.current?.focus();
  }, [replacing]);

  const errorText = state.error ? AI_KEY_FORM_MESSAGES[state.error] : null;

  return (
    <form action={formAction} className="mt-4 border-t border-rule pt-3">
      <h2 className="text-sm font-bold text-ink">KI-Zusammenfassung: eigener OpenAI-Schlüssel (optional)</h2>
      <p id={ids.hint} className="mt-1 text-xs text-inkmute">
        Die KI-Zusammenfassung läuft normalerweise über unseren eigenen KI-Dienst. Ist er nicht erreichbar, nutzt die
        App stattdessen deinen OpenAI-Schlüssel. Die Kosten gehen dann auf dein OpenAI-Konto – auch wenn Teilnehmer auf
        „Zusammenfassen lassen“ klicken. Pro Abstimmung sind es höchstens 20 Zusammenfassungen in 24 Stunden.
      </p>
      <p className="mt-1 text-xs text-inkmute">
        Wird dein Schlüssel genutzt, gehen Titel, Vorschläge, Stimmenzahlen und Argumente mit den Anzeigenamen der
        Teilnehmer über dein OpenAI-Konto an OpenAI (USA). Speichere den Schlüssel nur, wenn das für deine Gruppe in
        Ordnung ist. <PrivacyLink />
      </p>
      <p className="mt-1 text-xs text-inkmute">
        Tipp: Lege bei OpenAI am besten einen eigenen Projekt-Schlüssel mit Ausgabenlimit an, schalte die Weitergabe
        von Daten an OpenAI (Data sharing) aus und widerrufe den Schlüssel, wenn die Abstimmung vorbei ist. Der
        Schlüssel wird verschlüsselt gespeichert und kann auch von dir nicht wieder angezeigt werden.
      </p>

      {revokedNotice && !aiKey && (
        <p role="alert" className="mt-2 text-sm font-medium text-red-600">
          {AI_KEY_REVOKED_NOTICE}
        </p>
      )}

      {aiKey && (
        <p className="mt-2 text-xs font-medium text-ink" data-ai-key-status>
          {formatAiKeyStatusLine(aiKey)}
        </p>
      )}

      {showInput && (
        <div id={ids.region}>
          <label htmlFor={ids.input} className="mt-2 block text-xs font-medium text-ink">
            OpenAI-Schlüssel
          </label>
          <Input
            ref={inputRef}
            id={ids.input}
            type="password"
            name="openai_api_key"
            placeholder="sk-…"
            maxLength={260}
            autoComplete="off"
            spellCheck={false}
            data-1p-ignore=""
            data-lpignore="true"
            data-form-type="other"
            aria-describedby={errorText ? `${ids.hint} ${ids.error}` : ids.hint}
            aria-invalid={Boolean(errorText) || undefined}
            className="mt-1 min-w-0"
          />
          <label className="mt-2 flex items-start gap-2 text-xs text-ink">
            <input type="checkbox" name="consent" className="mt-0.5 size-4 shrink-0 accent-[var(--color-accent-strong)]" />
            <span>Ich habe den Hinweis gelesen und bin für die Nutzung meines OpenAI-Kontos verantwortlich.</span>
          </label>
        </div>
      )}

      <div className="mt-2 flex flex-wrap gap-2">
        {showInput && (
          <Button type="submit" name="mode" value="save" disabled={isPending} className={WRAP}>
            Speichern und prüfen
          </Button>
        )}
        {aiKey && !replacing && (
          <>
            <Button type="submit" name="mode" value="test" variant="outline" disabled={isPending} className={WRAP} formNoValidate>
              Testen
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              className={WRAP}
              aria-expanded={replacing}
              aria-controls={ids.region}
              onClick={() => setReplacingFrom(state)}
            >
              Ersetzen
            </Button>
            <Button
              type="submit"
              name="mode"
              value="remove"
              variant="outline"
              disabled={isPending}
              className={WRAP}
              formNoValidate
              onClick={(event) => {
                if (!window.confirm("Schlüssel wirklich entfernen?")) event.preventDefault();
              }}
            >
              Entfernen
            </Button>
          </>
        )}
        {aiKey && replacing && (
          <Button type="button" variant="outline" disabled={isPending} className={WRAP} onClick={() => setReplacingFrom(null)}>
            Abbrechen
          </Button>
        )}
      </div>

      {isPending && (
        <p role="status" className="mt-2 text-sm text-inkmute">
          Prüfe den Schlüssel bei OpenAI …
        </p>
      )}
      {!isPending && errorText && (
        <p id={ids.error} role="alert" className="mt-2 text-sm font-medium text-red-600">
          {errorText}
        </p>
      )}
      {!isPending && state.ok && state.notice && (
        <p role="status" className="mt-2 text-sm text-inkmute">
          {AI_KEY_FORM_MESSAGES[state.notice]}
        </p>
      )}
    </form>
  );
}
