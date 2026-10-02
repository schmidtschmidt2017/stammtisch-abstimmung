"use client";

import { useActionState } from "react";

import { setSiteTitleAction, type SetSiteTitleState } from "@/app/poll/[token]/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DEFAULT_SITE_TITLE, MAX_SITE_TITLE_LENGTH, SITE_TITLE_MESSAGES } from "@/lib/branding";
import { POLL_NOT_FOUND_MESSAGE } from "@/lib/access-rules";
import { RATE_LIMIT_MESSAGES } from "@/lib/limits";

const initialState: SetSiteTitleState = {};

const ERROR_MESSAGES: Record<NonNullable<SetSiteTitleState["error"]>, string> = {
  ...SITE_TITLE_MESSAGES,
  FORBIDDEN: "Nur der Organisator kann die Überschrift ändern.",
  NOT_FOUND: POLL_NOT_FOUND_MESSAGE,
  RATE_LIMITED: RATE_LIMIT_MESSAGES.write,
  UNKNOWN: "Speichern fehlgeschlagen. Bitte versuche es erneut.",
};

/** 012/US2: Ueberschrift und Tab-Titel dieser Abstimmung (nur Organisator). */
export function SiteTitleForm({ pollToken, siteTitle }: { pollToken: string; siteTitle: string | null }) {
  const action = setSiteTitleAction.bind(null, pollToken);
  const [state, formAction, isPending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="mt-4 border-t border-rule pt-3">
      <h2 className="text-sm font-bold text-ink">Überschrift und Tab-Titel</h2>
      <p className="mt-1 text-xs text-inkmute">
        Steht oben in der Kopfzeile und im Browser-Tab dieser Abstimmung. Leer = „{DEFAULT_SITE_TITLE}“.
      </p>
      <label htmlFor="site-title" className="mt-2 block text-xs font-medium text-ink">
        Überschrift
      </label>
      <div className="mt-1 flex flex-wrap gap-2">
        <Input
          id="site-title"
          name="siteTitle"
          key={siteTitle ?? "standard"}
          defaultValue={siteTitle ?? ""}
          placeholder={DEFAULT_SITE_TITLE}
          maxLength={MAX_SITE_TITLE_LENGTH}
          className="min-w-0 flex-1 basis-40"
        />
        <Button type="submit" name="mode" value="save" disabled={isPending} className="shrink-0">
          Speichern
        </Button>
      </div>
      {siteTitle && (
        <Button type="submit" name="mode" value="reset" variant="outline" disabled={isPending} className="mt-2">
          Standard wiederherstellen
        </Button>
      )}
      {state.error && (
        <p role="alert" className="mt-2 text-sm font-medium text-red-600">
          {ERROR_MESSAGES[state.error]}
        </p>
      )}
      {state.ok && !isPending && (
        <p role="status" className="mt-2 text-sm text-inkmute">
          Gespeichert.
        </p>
      )}
    </form>
  );
}
