import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

interface CookieToSet {
  name: string;
  value: string;
  options?: CookieOptions;
}

let warnedMissingAppKey = false;

/**
 * 005: Jede Anfrage traegt den geheimen App-Schluessel. Die Datenbank laesst
 * nur solche Anfragen zu (Migration 0009, specs/005-missbrauchsschutz).
 */
function appKeyHeaders(): Record<string, string> {
  const key = process.env.APP_DB_KEY;
  if (!key) {
    if (!warnedMissingAppKey) {
      warnedMissingAppKey = true;
      console.error("APP_DB_KEY fehlt - die Datenbank lehnt Anfragen ab, sobald 0009 aktiv ist");
    }
    return {};
  }
  return { "x-app-db-key": key };
}

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: { headers: appKeyHeaders() },
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: CookieToSet[]) {
          // Server Actions duerfen Cookies schreiben; in reinen Server
          // Components (ohne Mutation) wird dieser Aufruf ignoriert.
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // no-op: wird von einer Server Component ohne Schreibrechte aufgerufen
          }
        },
      },
    },
  );
}
