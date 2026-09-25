import { createClient } from "@supabase/supabase-js";

/**
 * Integrationstests laufen gegen eine lokale Supabase-Instanz
 * (`npx supabase start`, siehe specs/001-tricider-kern-flow/quickstart.md).
 * Sie sprechen die Datenbank direkt an (statt ueber die Next.js Server
 * Actions), weil `next/headers`-Cookies ausserhalb des Next.js-Request-
 * Kontexts nicht verfuegbar sind. Dadurch wird das Datenmodell
 * (data-model.md: Constraints, RLS) end-to-end gegen echtes Postgres
 * geprueft, unabhaengig vom Next.js-Request-Lifecycle.
 */
export function createTestClient() {
  const url = process.env.SUPABASE_URL ?? "http://127.0.0.1:54321";
  const anonKey = process.env.SUPABASE_ANON_KEY;

  if (!anonKey) {
    throw new Error(
      "SUPABASE_ANON_KEY fehlt. Lokale Supabase-Instanz starten (`npx supabase start`) " +
        "und den ausgegebenen anon key als SUPABASE_ANON_KEY env var setzen.",
    );
  }

  // 005: Seit Migration 0009 antwortet die Datenbank nur mit App-Schluessel.
  const appKey = process.env.APP_DB_KEY;
  return createClient(url, anonKey, {
    global: { headers: appKey ? { "x-app-db-key": appKey } : {} },
  });
}
