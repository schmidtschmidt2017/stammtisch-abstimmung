import { NextResponse, type NextRequest } from "next/server";

import { isValidAdminKey } from "@/lib/admin-key";
import { adminKeyCookie } from "@/lib/organizer";
import { createClient } from "@/lib/supabase/server";

/**
 * 004/US1: Admin-Link oeffnen (FR-004/FR-005, contracts/server-actions.md).
 * Bei gueltigem Schluessel wird dieser Browser Organisator. Danach geht es
 * immer sofort auf den Teilnahme-Link, damit der Schluessel nicht in der
 * Adresszeile bleibt und unter dieser URL nie eine Seite gerendert wird.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ token: string; key: string }> },
) {
  const { token, key } = await params;
  const pollUrl = new URL(`/poll/${encodeURIComponent(token)}`, request.url);

  const supabase = await createClient();
  const { data: poll, error } = await supabase
    .from("polls")
    .select("admin_key_hash")
    .eq("token", token)
    .maybeSingle();

  let response: NextResponse;
  if (error || !poll) {
    // Unbekannte Abstimmung: die Seite zeigt "Abstimmung nicht gefunden".
    response = NextResponse.redirect(pollUrl, 303);
  } else if (isValidAdminKey(key, poll.admin_key_hash)) {
    response = NextResponse.redirect(pollUrl, 303);
    const cookie = adminKeyCookie(token, key);
    response.cookies.set(cookie.name, cookie.value, cookie.options);
  } else {
    pollUrl.searchParams.set("admin", "ungueltig");
    response = NextResponse.redirect(pollUrl, 303);
  }

  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
