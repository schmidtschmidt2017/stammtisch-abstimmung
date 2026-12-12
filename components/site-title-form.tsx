"use client";

import { useActionState } from "react";

import { setSiteTitleAction, type SetSiteTitleState } from "@/app/poll/[token]/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMessages } from "@/components/i18n-provider";
import { MAX_SITE_TITLE_LENGTH } from "@/lib/branding";
import type { Messages } from "@/lib/i18n/messages";

const initialState: SetSiteTitleState = {};

function errorMessages(t: Messages): Record<NonNullable<SetSiteTitleState["error"]>, string> {
  return {
    SITE_TITLE_TOO_LONG: t.siteTitle.SITE_TITLE_TOO_LONG(MAX_SITE_TITLE_LENGTH),
    FORBIDDEN: t.siteTitle.FORBIDDEN,
    NOT_FOUND: t.common.pollGone,
    RATE_LIMITED: t.rateLimit.write,
    UNKNOWN: t.common.saveFailed,
  };
}

/** 012/US2: Ueberschrift und Tab-Titel dieser Abstimmung (nur Organisator). */
export function SiteTitleForm({ pollToken, siteTitle }: { pollToken: string; siteTitle: string | null }) {
  const action = setSiteTitleAction.bind(null, pollToken);
  const [state, formAction, isPending] = useActionState(action, initialState);
  const t = useMessages();
  const defaultTitle = t.header.defaultTitle;

  return (
    <form action={formAction} className="mt-4 border-t border-rule pt-3">
      <h4 className="text-sm font-bold text-ink">{t.siteTitle.heading}</h4>
      <p className="mt-1 text-xs text-inkmute">
        {t.siteTitle.hint(defaultTitle)}
      </p>
      <label htmlFor="site-title" className="mt-2 block text-xs font-medium text-ink">
        {t.siteTitle.label}
      </label>
      <div className="mt-1 flex flex-wrap gap-2">
        <Input
          id="site-title"
          name="siteTitle"
          key={siteTitle ?? "standard"}
          defaultValue={siteTitle ?? ""}
          placeholder={defaultTitle}
          maxLength={MAX_SITE_TITLE_LENGTH}
          className="min-w-0 flex-1 basis-40"
        />
        <Button type="submit" name="mode" value="save" disabled={isPending} className="shrink-0">
          {t.common.save}
        </Button>
      </div>
      {siteTitle && (
        <Button type="submit" name="mode" value="reset" variant="outline" disabled={isPending} className="mt-2">
          {t.siteTitle.restore}
        </Button>
      )}
      {state.error && (
        <p role="alert" className="mt-2 text-sm font-medium text-red-600">
          {errorMessages(t)[state.error]}
        </p>
      )}
      {state.ok && !isPending && (
        <p role="status" className="mt-2 text-sm text-inkmute">
          {t.common.saved}
        </p>
      )}
    </form>
  );
}
