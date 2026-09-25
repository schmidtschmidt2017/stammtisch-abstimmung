import { createHmac } from "node:crypto";

import { headers } from "next/headers";

import { RATE_LIMITS, type RateLimitBucket } from "@/lib/limits";
import { createClient } from "@/lib/supabase/server";

/**
 * 005: Bremse je IP-Adresse (specs/005-missbrauchsschutz, research.md
 * Punkte 2-4). Gezaehlt wird atomar in der Datenbank
 * (public.consume_rate_limit), gespeichert wird nur ein HMAC der IP.
 */

type HeaderSource = Pick<Headers, "get">;

/**
 * Echte IP des Besuchers. Vercel setzt x-real-ip und x-forwarded-for selbst
 * und ueberschreibt Angaben des Clients.
 */
export function clientIp(source: HeaderSource): string {
  const realIp = source.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }
  const forwarded = source.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "unbekannt";
}

/** HMAC-SHA256 der IP mit dem App-Schluessel: 64 Hex-Zeichen (FR-012). */
export function clientSubject(ip: string, key: string): string {
  return createHmac("sha256", key).update(ip, "utf8").digest("hex");
}

/**
 * true = Aktion erlaubt. Faellt die Zaehlung aus oder fehlt der Schluessel,
 * wird die Aktion zugelassen (FR-009) - die Bremse darf die App nicht
 * lahmlegen; das Schloss (0009) haengt davon nicht ab.
 */
export async function consumeRateLimit(bucket: RateLimitBucket): Promise<boolean> {
  const key = process.env.APP_DB_KEY;
  if (!key) {
    console.error("Bremse: APP_DB_KEY fehlt - Aktion ohne Zaehlung zugelassen");
    return true;
  }

  const { limit, windowSeconds } = RATE_LIMITS[bucket];
  const subject = clientSubject(clientIp(await headers()), key);

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("consume_rate_limit", {
      p_bucket: bucket,
      p_subject: subject,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    });
    if (error || typeof data !== "boolean") {
      console.error("Bremse: Zaehlung fehlgeschlagen - Aktion zugelassen", error);
      return true;
    }
    return data;
  } catch (error) {
    console.error("Bremse: Zaehlung fehlgeschlagen - Aktion zugelassen", error);
    return true;
  }
}
