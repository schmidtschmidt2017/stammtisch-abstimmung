import { timingSafeEqual } from "node:crypto";

import { cookies } from "next/headers";

/**
 * 008: Betreiber-Zugang (pflegt die Grundliste des Wortfilters). Der geheime
 * Schluessel steht in OPERATOR_KEY; der Betreiber-Link setzt ihn als
 * httpOnly-Cookie. Ohne OPERATOR_KEY gibt es keinen Zugang.
 */

export const OPERATOR_COOKIE = "operator_key";
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export function isValidOperatorKey(key: string | null | undefined): boolean {
  const expected = process.env.OPERATOR_KEY;
  if (!expected || !key) {
    return false;
  }
  const a = Buffer.from(expected);
  const b = Buffer.from(key);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function isOperator(): Promise<boolean> {
  const cookieStore = await cookies();
  return isValidOperatorKey(cookieStore.get(OPERATOR_COOKIE)?.value);
}

export function operatorCookie(key: string) {
  return {
    name: OPERATOR_COOKIE,
    value: key,
    options: {
      path: "/betreiber",
      maxAge: ONE_YEAR_SECONDS,
      sameSite: "lax" as const,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
    },
  };
}
