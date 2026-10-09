import "server-only";

import { helpIndexReadyWith, searchHelpChunksWith, type HelpHit } from "@/lib/help/search";
import { createClient } from "@/lib/supabase/server";

/*
 * 015: Hilfe-Index fuer die Server Action - mit dem Server-Client der App
 * (Kopfeintrag x-app-db-key, RLS). Schreiben kann die App nicht.
 */

export async function searchHelpChunks(vector: number[], count: number, timeoutMs: number): Promise<HelpHit[]> {
  return searchHelpChunksWith(await createClient(), vector, count, timeoutMs);
}

export async function helpIndexReady(): Promise<boolean> {
  try {
    return await helpIndexReadyWith(await createClient());
  } catch {
    return false;
  }
}
