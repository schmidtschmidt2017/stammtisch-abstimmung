"use client";

import { Globe } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { setLocaleAction } from "@/app/locale-actions";
import { useLocale, useMessages } from "@/components/i18n-provider";
import { LOCALE_NAMES, LOCALES, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

/**
 * 018/FR-003: Sprache waehlen - links in der Kopfzeile. Sichtbar sind Globus
 * und Kuerzel; darueber liegt ein unsichtbares natives <select>, damit
 * Tastatur, Screenreader und die Auswahl am Handy wie gewohnt funktionieren.
 * Die Liste nennt jede Sprache in ihr selbst. Eingaben auf der Seite bleiben
 * erhalten: der Server rendert nur neu, Client-Zustand bleibt.
 */
export function LanguageSwitcher() {
  const locale = useLocale();
  const t = useMessages();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  // Sofort das neue Kuerzel zeigen, bis der Server neu gerendert hat.
  const [chosen, setChosen] = useState<Locale | null>(null);
  const shown = isPending && chosen ? chosen : locale;

  function change(value: string) {
    const next = LOCALES.find((candidate) => candidate === value);
    if (!next || next === locale) return;
    setChosen(next);
    startTransition(async () => {
      await setLocaleAction(next);
      router.refresh();
    });
  }

  return (
    <div
      className={cn(
        "relative inline-flex min-h-10 items-center gap-1 justify-self-start rounded-md px-2 text-sm font-bold uppercase ring-1 ring-white/50 transition focus-within:ring-2 focus-within:ring-white hover:ring-white",
        isPending && "opacity-70",
      )}
    >
      <Globe className="size-4 shrink-0" aria-hidden="true" />
      <span aria-hidden="true">{shown}</span>
      <select
        value={shown}
        onChange={(event) => change(event.target.value)}
        disabled={isPending}
        aria-label={t.header.language}
        data-language-switcher
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        {LOCALES.map((option) => (
          <option key={option} value={option} lang={option}>
            {LOCALE_NAMES[option]}
          </option>
        ))}
      </select>
    </div>
  );
}
