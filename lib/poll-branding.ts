import { cache } from "react";

import { resolveSiteTitle } from "@/lib/branding";
import { loadCensor } from "@/lib/censor-words";
import { createClient } from "@/lib/supabase/server";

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
  const supabase = await createClient();
  const { data: poll } = await supabase
    .from("polls")
    .select("id, site_title")
    .eq("token", token)
    .maybeSingle();
  if (!poll) {
    return { title: resolveSiteTitle(null), customTitle: null, logoVersion: null };
  }
  const [censor, { data: logo }] = await Promise.all([
    loadCensor(supabase, poll.id),
    supabase.from("poll_logos").select("updated_at").eq("poll_id", poll.id).maybeSingle(),
  ]);
  return {
    title: censor(resolveSiteTitle(poll.site_title)),
    customTitle: poll.site_title ?? null,
    logoVersion: logo ? String(Date.parse(logo.updated_at)) : null,
  };
});
