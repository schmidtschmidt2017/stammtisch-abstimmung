import "server-only";

import { cookies, headers } from "next/headers";

import { LOCALE_COOKIE, resolveLocale, type Locale } from "@/lib/i18n/config";
import { getMessages, type Messages } from "@/lib/i18n/messages";

/**
 * 018/FR-002: Sprache dieser Anfrage - Cookie, sonst Browsersprache, sonst
 * Deutsch. Fuer Server-Komponenten und Server Actions.
 */
export async function getLocale(): Promise<Locale> {
  const [cookieStore, headerList] = await Promise.all([cookies(), headers()]);
  return resolveLocale(cookieStore.get(LOCALE_COOKIE)?.value, headerList.get("accept-language"));
}

/** Woerterbuch der Sprache dieser Anfrage. */
export async function getRequestMessages(): Promise<Messages> {
  return getMessages(await getLocale());
}
