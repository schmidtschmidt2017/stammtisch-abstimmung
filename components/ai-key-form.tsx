"use client";

import { useActionState, useEffect, useId, useRef, useState } from "react";

import { setAiKeyAction, type AiKeyActionState } from "@/app/poll/[token]/ai-key-actions";
import { PrivacyLink } from "@/components/privacy-link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLocale } from "@/components/i18n-provider";
import { formatAiKeyStatusLine, type AiKeyView } from "@/lib/ai-key-flow";
import { getMessages } from "@/lib/i18n/messages";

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
  const locale = useLocale();
  const t = getMessages(locale);
  const k = t.aiKey;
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

  const errorText = state.error ? k.messages[state.error] : null;

  return (
    <form action={formAction} className="mt-4 border-t border-rule pt-3">
      <h4 className="text-sm font-bold text-ink">{k.heading}</h4>
      <p id={ids.hint} className="mt-1 text-xs text-inkmute">
        {k.hint}
      </p>
      <p className="mt-1 text-xs text-inkmute">
        {k.dataHint} <PrivacyLink />
      </p>
      <p className="mt-1 text-xs text-inkmute">
        {k.tip}
      </p>

      {revokedNotice && !aiKey && (
        <p role="alert" className="mt-2 text-sm font-medium text-red-600">
          {k.revoked}
        </p>
      )}

      {aiKey && (
        <p className="mt-2 text-xs font-medium text-ink" data-ai-key-status>
          {formatAiKeyStatusLine(aiKey, locale)}
        </p>
      )}

      {showInput && (
        <div id={ids.region}>
          <label htmlFor={ids.input} className="mt-2 block text-xs font-medium text-ink">
            {k.keyLabel}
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
            <span>{k.consent}</span>
          </label>
        </div>
      )}

      <div className="mt-2 flex flex-wrap gap-2">
        {showInput && (
          <Button type="submit" name="mode" value="save" disabled={isPending} className={WRAP}>
            {k.saveAndCheck}
          </Button>
        )}
        {aiKey && !replacing && (
          <>
            <Button type="submit" name="mode" value="test" variant="outline" disabled={isPending} className={WRAP} formNoValidate>
              {k.test}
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
              {k.replace}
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
                if (!window.confirm(k.confirmRemove)) event.preventDefault();
              }}
            >
              {t.common.remove}
            </Button>
          </>
        )}
        {aiKey && replacing && (
          <Button type="button" variant="outline" disabled={isPending} className={WRAP} onClick={() => setReplacingFrom(null)}>
            {t.common.cancel}
          </Button>
        )}
      </div>

      {isPending && (
        <p role="status" className="mt-2 text-sm text-inkmute">
          {k.checking}
        </p>
      )}
      {!isPending && errorText && (
        <p id={ids.error} role="alert" className="mt-2 text-sm font-medium text-red-600">
          {errorText}
        </p>
      )}
      {!isPending && state.ok && state.notice && (
        <p role="status" className="mt-2 text-sm text-inkmute">
          {k.messages[state.notice]}
        </p>
      )}
    </form>
  );
}
