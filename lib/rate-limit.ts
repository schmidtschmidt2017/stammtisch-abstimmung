import { createHmac } from "node:crypto";

import { headers } from "next/headers";

import { RATE_LIMITS, STRICT_RATE_LIMITS, type RateLimitBucket, type StrictRateLimit } from "@/lib/limits";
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

/** 014: Zaehler je Abstimmung - enthaelt nie IP oder Teilnehmer-Kennung. */
export function pollSubject(pollId: string, key: string): string {
  return createHmac("sha256", key).update(`poll:${pollId}`, "utf8").digest("hex");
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

/**
 * 014/FR-028: Strenge Bremse fuer Aufrufe, die den Organisator Geld kosten.
 * Anders als consumeRateLimit fail-closed: Faellt die Zaehlung aus oder fehlt
 * der Schluessel, wird die Aktion NICHT erlaubt ("error").
 */
export async function consumeStrictRateLimit(
  kind: StrictRateLimit,
  target: { pollId: string } | "ip",
): Promise<"allowed" | "limited" | "error"> {
  const key = process.env.APP_DB_KEY;
  if (!key) {
    console.error("[rate-limit] strenge Bremse ohne APP_DB_KEY - abgelehnt", { kind });
    return "error";
  }
  const { bucket, limit, windowSeconds } = STRICT_RATE_LIMITS[kind];
  try {
    const subject = target === "ip" ? clientSubject(clientIp(await headers()), key) : pollSubject(target.pollId, key);
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("consume_rate_limit", {
      p_bucket: bucket,
      p_subject: subject,
      p_limit: limit,
      p_window_seconds: windowSeconds,
    });
    if (error || typeof data !== "boolean") {
      // 22023 / 23514 = Bucket unbekannt -> Migration 0018 fehlt (FR-035).
      console.error("[ai-summary] KONFIGURATIONSFEHLER", { reason: "strict rate limit failed", kind, code: error?.code });
      return "error";
    }
    return data ? "allowed" : "limited";
  } catch (error) {
    console.error("[rate-limit] strenge Bremse fehlgeschlagen - abgelehnt", { kind, name: (error as Error).name });
    return "error";
  }
}
