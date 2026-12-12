import { cache } from "react";
import { after } from "next/server";

import { resolveSiteTitle } from "@/lib/branding";
import { loadCensor } from "@/lib/censor-words";
import { getLocale } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import { createTranslateDeps, translateTexts } from "@/lib/text-translation";

export interface PollBranding {
  /** Ueberschrift und Tab-Titel (gefiltert), sonst der Standard. */
  title: string;
  /** Eigene Eingabe des Organisators, null = Standard. */
  customTitle: string | null;
  /** Stand des eigenen Logos (fuer ?v=), null = Standard-Logo. */
  logoVersion: string | null;
}

/**
 * 012: Kopfzeile einer Abstimmung. Einmal je Anfrage geladen - Layout und
 * Tab-Titel teilen sich das Ergebnis.
 */
export const getPollBranding = cache(async (token: string): Promise<PollBranding> => {
  // 018: ohne eigenen Titel der Standard in der Sprache des Besuchers.
  const [supabase, locale] = await Promise.all([createClient(), getLocale()]);
  const { data: poll } = await supabase
    .from("polls")
    .select("id, site_title")
    .eq("token", token)
    .maybeSingle();
  if (!poll) {
    return { title: resolveSiteTitle(null, locale), customTitle: null, logoVersion: null };
  }
  const [censor, { data: logo }] = await Promise.all([
    loadCensor(supabase, poll.id),
    supabase.from("poll_logos").select("updated_at").eq("poll_id", poll.id).maybeSingle(),
  ]);
  const title = censor(resolveSiteTitle(poll.site_title, locale));
  // 021: eine eigene Ueberschrift wird wie alle Texte uebersetzt; der
  // Standardtitel kommt schon aus dem Woerterbuch.
  const translated = poll.site_title
    ? (await translateTexts([title], locale, createTranslateDeps(supabase, poll.id, locale, (task) => after(task)))).get(title)
    : undefined;
  return {
    title: translated ?? title,
    customTitle: poll.site_title ?? null,
    logoVersion: logo ? String(Date.parse(logo.updated_at)) : null,
  };
});
