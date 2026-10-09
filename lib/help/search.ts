import type { SupabaseClient } from "@supabase/supabase-js";

import type { HelpDocId } from "@/lib/help/documents";

/*
 * 015: Suche im Hilfe-Index (contracts/database.md). Nimmt jeden
 * Supabase-Client - die App den Server-Client (lib/help/store.ts), der
 * Pruefbefehl seinen Skript-Client. Lesen geht nur mit App-Schluessel (RLS).
 */

export interface HelpHit {
  id: string;
  doc: HelpDocId;
  docTitle: string;
  heading: string;
  chunkIndex: number;
  content: string;
  similarity: number;
}

type Row = { id: string; doc: HelpDocId; doc_title: string; heading: string; chunk_index: number; content: string; similarity: number };

/** Top-k nach Kosinus-Aehnlichkeit. Wirft bei jedem Fehler - ohne Details nach aussen. */
export async function searchHelpChunksWith(
  client: Pick<SupabaseClient, "rpc">,
  vector: number[],
  count: number,
  timeoutMs: number,
): Promise<HelpHit[]> {
  const { data, error } = await client
    .rpc("match_help_chunks", { p_query: vector, p_count: count })
    .abortSignal(AbortSignal.timeout(Math.max(1, timeoutMs)));
  if (error || !Array.isArray(data)) throw new Error(`match_help_chunks ${error?.code ?? "ohne Daten"}`);
  return (data as Row[]).map((row) => ({
    id: row.id,
    doc: row.doc,
    docTitle: row.doc_title,
    heading: row.heading,
    chunkIndex: row.chunk_index,
    content: row.content,
    similarity: Number(row.similarity),
  }));
}

/** Index lesbar und nicht leer? Fehler zaehlen als "nein". */
export async function helpIndexReadyWith(client: Pick<SupabaseClient, "rpc">): Promise<boolean> {
  try {
    const { data, error } = await client.rpc("help_index_ready");
    return !error && data === true;
  } catch {
    return false;
  }
}
