import { cookies } from "next/headers";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

function displayNameCookieName(pollToken: string) {
  return `display_name_${pollToken}`;
}

function clientIdCookieName(pollToken: string) {
  return `client_id_${pollToken}`;
}

export interface ParticipantIdentity {
  displayName: string | null;
  clientId: string | null;
}

/**
 * Liest Anzeigename + Client-ID aus den Cookies (US-B2 AC2: wiederkehrender
 * Besuch). Kann in Server Components und Server Actions genutzt werden.
 */
export async function getParticipantIdentity(
  pollToken: string,
): Promise<ParticipantIdentity> {
  const cookieStore = await cookies();
  return {
    displayName: cookieStore.get(displayNameCookieName(pollToken))?.value ?? null,
    clientId: cookieStore.get(clientIdCookieName(pollToken))?.value ?? null,
  };
}

/**
 * Setzt Anzeigename + (bei Bedarf neu erzeugte) Client-ID als Cookies
 * (US-B2 AC1: erster Besuch). Muss aus einer Server Action aufgerufen werden.
 */
export async function persistDisplayName(
  pollToken: string,
  displayName: string,
): Promise<{ clientId: string }> {
  const cookieStore = await cookies();
  const existingClientId = cookieStore.get(clientIdCookieName(pollToken))?.value;
  const clientId = existingClientId ?? crypto.randomUUID();

  const cookieOptions = {
    path: "/",
    maxAge: ONE_YEAR_SECONDS,
    sameSite: "lax" as const,
  };

  cookieStore.set(displayNameCookieName(pollToken), displayName, cookieOptions);
  cookieStore.set(clientIdCookieName(pollToken), clientId, cookieOptions);

  return { clientId };
}
