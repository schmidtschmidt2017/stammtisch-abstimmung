"use server";

import { after } from "next/server";

import { decryptApiKey } from "@/lib/ai-key-crypto";
import { loadAiKeyRecord, loadMasterKeys, reencryptAiKey, setAiKeyStatus } from "@/lib/ai-key-store";
import { runHelpChain } from "@/lib/help/chain";
import { runHelpQuestion } from "@/lib/help/flow";
import { validateHelpQuestion, type HelpAnswer, type HelpError } from "@/lib/help/messages";
import { buildHelpAnswerBody, embedTexts, requestHelpAnswer } from "@/lib/help/openai";
import { helpIndexReady, searchHelpChunks } from "@/lib/help/store";
import { openAiModel } from "@/lib/openai-core";
import { requireOrganizer } from "@/lib/poll-access";
import { consumeRateLimit, consumeStrictRateLimit } from "@/lib/rate-limit";

/*
 * 015: "Hilfe fragen" im Organisator-Bereich (specs/015-rag-hilfe-chat,
 * contracts/help-action.md). Exportiert nur askHelpAction; Kette und Ablauf
 * stehen rein in lib/help/. Die Antwort enthaelt nie Key, Treffer oder Werte.
 */

/** FR-024: spaetestens nach 20 s antworten. */
const DEADLINE_MS = 18_000;

export type HelpActionState = { question?: string; answer?: HelpAnswer; error?: HelpError };

/**
 * Ohne vorherigen Zustand: die letzte Frage und Antwort bleiben im Browser und
 * gehen nicht bei jeder neuen Frage zurueck an den Server (FR-031).
 */
export async function askHelpAction(pollToken: string, formData: FormData): Promise<HelpActionState> {
  const deadline = Date.now() + DEADLINE_MS;
  const access = await requireOrganizer(pollToken, "askHelp");
  if (!access.ok) {
    return { error: access.error };
  }
  const checked = validateHelpQuestion(formData.get("question"));
  if (!checked.ok) {
    return { error: checked.error };
  }
  const question = checked.question;
  if (!(await consumeRateLimit("help_question"))) {
    return { question, error: "RATE_LIMITED" };
  }

  const pollId = access.poll.id;
  const model = openAiModel();
  // Status-Updates und Log nach der Antwort - zaehlen nicht zur Wartezeit.
  const later = (task: () => unknown) => after(async () => void (await task()));

  const result = await runHelpQuestion(
    { question, deadline },
    {
      now: Date.now,
      loadKey: async () => {
        const record = await loadAiKeyRecord(pollId);
        return record ? { pollId, record } : null;
      },
      masterKeys: loadMasterKeys,
      decrypt: decryptApiKey,
      indexReady: helpIndexReady,
      consumePollLimit: (id) => consumeStrictRateLimit("help_question_poll", { pollId: id }),
      runChain: ({ apiKey, question: asked, deadline: until }) =>
        runHelpChain(
          { question: asked, deadline: until },
          {
            now: Date.now,
            embed: (text, timeoutMs) => embedTexts(apiKey, [text], timeoutMs),
            search: searchHelpChunks,
            answer: (q, hits, timeoutMs) => requestHelpAnswer(apiKey, buildHelpAnswerBody(q, hits, model), timeoutMs),
          },
        ),
      setKeyStatus: (id, status, iv) => later(() => setAiKeyStatus(id, status, iv)),
      reencrypt: (id, apiKey, iv, status) => later(() => reencryptAiKey(id, apiKey, iv, status)),
      log: (entry) => later(() => console.info("[help] result", entry)),
      configError: (detail) => console.error("[help] KONFIGURATIONSFEHLER", detail),
    },
  );

  return result.ok ? { question, answer: result.answer } : { question, error: result.error };
}
