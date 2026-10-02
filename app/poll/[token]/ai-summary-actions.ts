"use server";

import {
  buildSummaryRequest,
  parseSummaryResponse,
  type AiSummary,
  type AiSummaryError,
} from "@/lib/ai-summary";
import { getParticipantIdentity } from "@/lib/display-name";
import { consumeRateLimit } from "@/lib/rate-limit";

import { getPoll } from "./actions";

/*
 * 013: KI-Zusammenfassung ueber n8n (specs/013-ki-zusammenfassung). Der
 * Browser ruft nie direkt n8n auf: diese Action prueft die Bremse und
 * schickt die (schon gefilterten) Daten mit geheimem Schluessel an den
 * Webhook. Nichts wird gespeichert - der Text geht nur an den Klickenden.
 */

/** KI braucht etwa 10 Sekunden; danach abbrechen statt ewig zu warten. */
const N8N_TIMEOUT_MS = 45_000;

export type AiSummaryResult = { ok: true; summary: AiSummary } | { ok: false; error: AiSummaryError };

function fail(reason: string, detail?: unknown): AiSummaryResult {
  console.error("[ai-summary] failed", { reason, detail });
  return { ok: false, error: "UNAVAILABLE" };
}

export async function requestAiSummaryAction(pollToken: string): Promise<AiSummaryResult> {
  const url = process.env.N8N_SUMMARY_URL;
  const secret = process.env.N8N_SUMMARY_SECRET;
  if (!url || !secret) {
    return fail("N8N_SUMMARY_URL oder N8N_SUMMARY_SECRET fehlt");
  }

  const { clientId } = await getParticipantIdentity(pollToken);
  const result = await getPoll(pollToken, clientId);
  if ("error" in result) {
    return { ok: false, error: "NOT_FOUND" };
  }

  if (!(await consumeRateLimit("ai_summary"))) {
    return { ok: false, error: "RATE_LIMITED" };
  }

  const { poll } = result;
  const body = buildSummaryRequest({ title: poll.title, ended: poll.ended, options: poll.options });

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Summary-Key": secret },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(N8N_TIMEOUT_MS),
      cache: "no-store",
    });
  } catch (error) {
    return fail("n8n nicht erreichbar oder Zeitueberschreitung", (error as Error).name);
  }
  if (!response.ok) {
    return fail("n8n antwortet mit Fehler", response.status);
  }

  const summary = parseSummaryResponse(await response.json().catch(() => null));
  return summary ? { ok: true, summary } : fail("Antwort von n8n unbrauchbar");
}
