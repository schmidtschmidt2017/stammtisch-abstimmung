import { NextResponse, type NextRequest } from "next/server";

import { isValidOperatorKey, operatorCookie } from "@/lib/operator";

/**
 * 008/FR-007: Betreiber-Link oeffnen. Gueltiger Schluessel -> Cookie setzen
 * und sofort auf /betreiber weiterleiten (Schluessel nicht in der Adresszeile).
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ key: string }> },
) {
  const { key } = await params;
  const target = new URL("/betreiber", request.url);
  let response: NextResponse;
  if (isValidOperatorKey(key)) {
    response = NextResponse.redirect(target, 303);
    const cookie = operatorCookie(key);
    response.cookies.set(cookie.name, cookie.value, cookie.options);
  } else {
    target.searchParams.set("zugang", "ungueltig");
    response = NextResponse.redirect(target, 303);
  }
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
