"use server";

import { after } from "next/server";

import { buildSummaryRequest, type AiSummary, type AiSummaryError } from "@/lib/ai-summary";
import { decryptApiKey } from "@/lib/ai-key-crypto";
import { loadAiKeyByToken, loadMasterKeys, reencryptAiKey, setAiKeyStatus } from "@/lib/ai-key-store";
import { callN8nSummary, runAiSummaryPipeline } from "@/lib/ai-summary-fallback";
import { getParticipantIdentity } from "@/lib/display-name";
import { getMessages } from "@/lib/i18n/messages";
import { getLocale } from "@/lib/i18n/server";
import { openAiModel, runOpenAiSummary } from "@/lib/openai-summary";
import { consumeRateLimit, consumeStrictRateLimit } from "@/lib/rate-limit";

import { getPoll } from "./actions";

/*
 * 013/014: KI-Zusammenfassung - zuerst n8n, bei Ausfall OpenAI mit dem Key
 * des Organisators (specs/014-ki-openai-fallback). Der Browser ruft nie
 * direkt n8n oder OpenAI auf. Nichts wird gespeichert - der Text geht nur
 * an den Klickenden. Die Logik steht rein in lib/ai-summary-fallback.ts;
 * hier wird nur verdrahtet. FR-022: diese Datei exportiert nur
 * requestAiSummaryAction (und Typen).
 */

/** 014/FR-009: spaetestens nach 50 s antworten (maxDuration 60 in page.tsx). */
const DEADLINE_MS = 50_000;

export type AiSummaryResult = { ok: true; summary: AiSummary } | { ok: false; error: AiSummaryError };

export async function requestAiSummaryAction(pollToken: string): Promise<AiSummaryResult> {
  const deadline = Date.now() + DEADLINE_MS;
  const { clientId } = await getParticipantIdentity(pollToken);
  const result = await getPoll(pollToken, clientId);
  if ("error" in result) {
    return { ok: false, error: "NOT_FOUND" };
  }
  if (!(await consumeRateLimit("ai_summary"))) {
    return { ok: false, error: "RATE_LIMITED" };
  }

  const { poll } = result;
  // 018/FR-008: in der Sprache, die der Klickende eingestellt hat.
  const language = await getLocale();
  const request = buildSummaryRequest({ title: poll.title, ended: poll.ended, options: poll.options, language });
  // Status-Updates und Logs nach der Antwort (after) - zaehlen nicht zur Wartezeit.
  const later = (task: () => unknown) => after(async () => void (await task()));

  const outcome = await runAiSummaryPipeline(
    { request, viewer: { isOrganizer: poll.viewer.isOrganizer, blocked: poll.viewer.blocked }, deadline },
    {
      now: Date.now,
      callN8n: (body, timeoutMs) =>
        callN8nSummary({ url: process.env.N8N_SUMMARY_URL, secret: process.env.N8N_SUMMARY_SECRET, body, timeoutMs }),
      loadKey: () => loadAiKeyByToken(pollToken),
      masterKeys: loadMasterKeys,
      decrypt: decryptApiKey,
      consumePollLimit: (pollId) => consumeStrictRateLimit("ai_summary_poll", { pollId }),
      runOpenAi: ({ apiKey, pollText, deadline: until, language: languageName }) =>
        runOpenAiSummary({ apiKey, pollText, model: openAiModel(), deadline: until, language: languageName }),
      setKeyStatus: (pollId, status, iv) => later(() => setAiKeyStatus(pollId, status, iv)),
      reencrypt: (pollId, apiKey, iv, status) => later(() => reencryptAiKey(pollId, apiKey, iv, status)),
      log: (entry) => later(() => console.info("[ai-summary] result", entry)),
      configError: (detail) => console.error("[ai-summary] KONFIGURATIONSFEHLER", detail),
    },
  );
  return localizeFixedText(outcome, language);
}

/** 018: Die festen Texte (n8n und OpenAI liefern sie deutsch) in der Sprache des Klickenden. */
function localizeFixedText(outcome: AiSummaryResult, language: Awaited<ReturnType<typeof getLocale>>): AiSummaryResult {
  if (!outcome.ok) return outcome;
  const { category } = outcome.summary;
  if (category !== "low_participation" && category !== "unknown") return outcome;
  return { ok: true, summary: { ...outcome.summary, summary: getMessages(language).aiSummary.fixed[category] } };
}
