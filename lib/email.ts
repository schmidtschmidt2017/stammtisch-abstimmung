/**
 * Versand ueber Resend. Wirft nie - Fehler werden geloggt. Ohne
 * RESEND_API_KEY wird nichts verschickt (lokal, Tests).
 */

const RESEND_ENDPOINT = "https://api.resend.com/emails";
// Absender, der ohne eigene Domain funktioniert - stellt aber NUR an die
// Adresse des Resend-Kontos zu. Mit bestaetigter Domain NOTIFY_FROM setzen.
export const DEFAULT_FROM = "Stammtisch-Abstimmung <onboarding@resend.dev>";
const REQUEST_TIMEOUT_MS = 10_000;

export interface OutgoingEmail {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export async function sendEmail(email: OutgoingEmail): Promise<{ sent: boolean }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { sent: false };
  }

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.NOTIFY_FROM || DEFAULT_FROM,
        to: [email.to],
        subject: email.subject,
        text: email.text,
        html: email.html,
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      console.error(`E-Mail fehlgeschlagen: HTTP ${response.status} ${await response.text()}`);
      return { sent: false };
    }
    return { sent: true };
  } catch (error) {
    console.error("E-Mail fehlgeschlagen:", error);
    return { sent: false };
  }
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Keine Zeilenumbrueche in Betreff/Kopfzeilen (Header-Injection). */
export function singleLine(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}
