import { cookies } from "next/headers";

import { isValidAdminKey } from "@/lib/admin-key";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

function adminKeyCookieName(pollToken: string) {
  return `admin_${pollToken}`;
}

/**
 * organizer    - Cookie passt zum gespeicherten Hash: keine Limits
 * member       - Abstimmung hat einen Organisator, dieser Browser ist es nicht
 * unrestricted - Abstimmung vor 004 ohne Organisator: keine Limits (FR-014)
 */
export type ViewerRole = "organizer" | "member" | "unrestricted";

/** Admin-Schluessel aus dem Organisator-Cookie dieser Abstimmung. */
export async function getAdminKey(pollToken: string): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(adminKeyCookieName(pollToken))?.value ?? null;
}

/**
 * Organisator-Cookie dieser Abstimmung. httpOnly: Skripte der Seite kommen
 * nicht an den Schluessel (research.md Punkt 2).
 */
export function adminKeyCookie(pollToken: string, key: string) {
  return {
    name: adminKeyCookieName(pollToken),
    value: key,
    options: {
      path: "/",
      maxAge: ONE_YEAR_SECONDS,
      sameSite: "lax" as const,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
    },
  };
}

/**
 * Merkt diesen Browser als Organisator (FR-003). Nur aus einer Server Action
 * aufrufen.
 */
export async function persistAdminKey(pollToken: string, key: string): Promise<void> {
  const cookieStore = await cookies();
  const { name, value, options } = adminKeyCookie(pollToken, key);
  cookieStore.set(name, value, options);
}

/**
 * Bestimmt die Rolle bei jedem Aufruf neu gegen den gespeicherten Hash - ein
 * manipulierter Cookie verschafft keine Rechte (FR-006).
 */
export async function resolveViewerRole(
  pollToken: string,
  adminKeyHash: string | null,
): Promise<ViewerRole> {
  if (!adminKeyHash) {
    return "unrestricted";
  }
  const key = await getAdminKey(pollToken);
  return isValidAdminKey(key, adminKeyHash) ? "organizer" : "member";
}
