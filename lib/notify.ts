/**
 * Benachrichtigt per E-Mail (Resend), wenn sich jemand mit Namen in eine
 * Abstimmung eintraegt. Ohne RESEND_API_KEY wird nichts verschickt - die
 * App funktioniert dann unveraendert weiter (lokal, Tests).
 */

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const DEFAULT_TO = "schmidt@schmidtschmidt.de";
// Absender-Adresse von Resend, die ohne eigene Domain funktioniert (nur an
// die E-Mail-Adresse des Resend-Kontos).
const DEFAULT_FROM = "Stammtisch-Abstimmung <onboarding@resend.dev>";
const REQUEST_TIMEOUT_MS = 10_000;

export interface JoinNotification {
  displayName: string;
  pollTitle: string;
  pollUrl: string;
  joinedAt: Date;
}

export interface JoinEmail {
  subject: string;
  text: string;
  html: string;
}

/** Deutsche Uhrzeit, unabhaengig von der Zeitzone des Servers (Vercel: UTC). */
export function formatJoinTime(date: Date): string {
  const formatted = new Intl.DateTimeFormat("de-DE", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Berlin",
  }).format(date);
  return `${formatted} Uhr`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function singleLine(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

export function buildJoinEmail(notification: JoinNotification): JoinEmail {
  const name = singleLine(notification.displayName);
  const title = singleLine(notification.pollTitle);
  const time = formatJoinTime(notification.joinedAt);
  const url = notification.pollUrl;

  return {
    subject: `${name} hat sich eingetragen – ${title}`,
    text: [
      `${name} hat sich in die Abstimmung „${title}“ eingetragen.`,
      "",
      `Name: ${name}`,
      `Zeit: ${time}`,
      `Abstimmung: ${title}`,
      `Link: ${url}`,
    ].join("\n"),
    html: `<p><strong>${escapeHtml(name)}</strong> hat sich in die Abstimmung „${escapeHtml(title)}“ eingetragen.</p>
<table cellpadding="4" style="border-collapse:collapse">
  <tr><td>Name:</td><td><strong>${escapeHtml(name)}</strong></td></tr>
  <tr><td>Zeit:</td><td>${escapeHtml(time)}</td></tr>
  <tr><td>Abstimmung:</td><td>${escapeHtml(title)}</td></tr>
</table>
<p><a href="${escapeHtml(url)}">Zur Abstimmung</a></p>`,
  };
}

/**
 * Verschickt die Benachrichtigung. Wirft nie - Fehler werden nur geloggt,
 * damit das Eintragen des Namens davon nicht abhaengt.
 */
export async function sendJoinNotification(
  notification: JoinNotification,
): Promise<{ sent: boolean }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { sent: false };
  }

  const email = buildJoinEmail(notification);

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.NOTIFY_FROM || DEFAULT_FROM,
        to: [process.env.NOTIFY_EMAIL || DEFAULT_TO],
        subject: email.subject,
        text: email.text,
        html: email.html,
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      console.error(
        `Benachrichtigung fehlgeschlagen: HTTP ${response.status} ${await response.text()}`,
      );
      return { sent: false };
    }

    return { sent: true };
  } catch (error) {
    console.error("Benachrichtigung fehlgeschlagen:", error);
    return { sent: false };
  }
}
