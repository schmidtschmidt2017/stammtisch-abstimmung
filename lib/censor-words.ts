import type { SupabaseClient } from "@supabase/supabase-js";

import { createCensor } from "@/lib/censor";

/**
 * 008: geltende Filterwoerter einer Abstimmung laden - Grundliste
 * (poll_id null) plus Ergaenzungen dieser Abstimmung. Nur serverseitig.
 */

export interface CensorWordEntry {
  id: string;
  word: string;
}

export interface CensorWords {
  global: CensorWordEntry[];
  poll: CensorWordEntry[];
}

export async function loadCensorWords(
  supabase: SupabaseClient,
  pollId: string | null,
): Promise<CensorWords> {
  let query = supabase.from("censor_words").select("id, word, poll_id").order("word");
  query = pollId ? query.or(`poll_id.is.null,poll_id.eq.${pollId}`) : query.is("poll_id", null);
  const { data, error } = await query;
  if (error) {
    // Ohne Liste lieber ungefiltert anzeigen als die Seite zu blockieren.
    console.error("Wortfilter: Liste nicht ladbar", error);
    return { global: [], poll: [] };
  }
  const rows = data ?? [];
  return {
    global: rows.filter((row) => row.poll_id === null).map(({ id, word }) => ({ id, word })),
    poll: rows.filter((row) => row.poll_id !== null).map(({ id, word }) => ({ id, word })),
  };
}

export function censorFor(words: CensorWords): (text: string) => string {
  return createCensor([...words.global, ...words.poll].map((entry) => entry.word));
}

export async function loadCensor(supabase: SupabaseClient, pollId: string) {
  return censorFor(await loadCensorWords(supabase, pollId));
}
