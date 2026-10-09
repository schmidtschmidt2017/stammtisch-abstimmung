"use server";

import { revalidatePath } from "next/cache";

import { decryptApiKey, encryptApiKey } from "@/lib/ai-key-crypto";
import { saveAiKeyFlow, testAiKeyFlow, type AiKeyError, type AiKeyFlowResult, type AiKeyNotice } from "@/lib/ai-key-flow";
import { deleteAiKey, loadAiKeyRecord, loadMasterKeys, setAiKeyStatus, upsertAiKey } from "@/lib/ai-key-store";
import { openAiModel, validateOpenAiKey } from "@/lib/openai-summary";
import { requireOrganizer } from "@/lib/poll-access";
import { consumeRateLimit, consumeStrictRateLimit } from "@/lib/rate-limit";

/*
 * 014: OpenAI-Key des Organisators speichern, testen, entfernen
 * (specs/014-ki-openai-fallback). FR-022: diese Datei exportiert nur
 * setAiKeyAction; Entschluesseln und OpenAI-Aufrufe stehen in lib/.
 * Die Antwort enthaelt nie den Key.
 */

export type AiKeyActionState = { ok?: true; notice?: AiKeyNotice; error?: AiKeyError };

/** ai_key_check: 5 je IP/Stunde UND 5 je Abstimmung/Tag, fail-closed (FR-027). */
async function consumeKeyCheck(pollId: string) {
  const byIp = await consumeStrictRateLimit("ai_key_check_ip", "ip");
  if (byIp !== "allowed") return byIp;
  return consumeStrictRateLimit("ai_key_check_poll", { pollId });
}

export async function setAiKeyAction(
  pollToken: string,
  _prevState: AiKeyActionState,
  formData: FormData,
): Promise<AiKeyActionState> {
  const mode = String(formData.get("mode") ?? "save");
  const access = await requireOrganizer(pollToken, "setAiKey");
  if (!access.ok) {
    return { error: access.error };
  }
  if (!(await consumeRateLimit("write"))) {
    return { error: "RATE_LIMITED" };
  }
  const pollId = access.poll.id;
  const model = openAiModel();
  let result: AiKeyFlowResult;

  if (mode === "remove") {
    result = (await deleteAiKey(pollId)) ? { ok: true, notice: "REMOVED" } : { error: "UNKNOWN" };
  } else if (mode === "test") {
    result = await testAiKeyFlow({
      loadRecord: () => loadAiKeyRecord(pollId),
      masterKeys: loadMasterKeys,
      decrypt: (record, master) => decryptApiKey(record, pollId, master),
      consumeCheck: () => consumeKeyCheck(pollId),
      validate: (apiKey) => validateOpenAiKey(apiKey, model),
      setStatus: (status, iv) => setAiKeyStatus(pollId, status, iv),
    });
  } else {
    result = await saveAiKeyFlow(
      { rawKey: String(formData.get("openai_api_key") ?? ""), consent: formData.get("consent") === "on" },
      {
        masterKeys: loadMasterKeys,
        consumeCheck: () => consumeKeyCheck(pollId),
        validate: (apiKey) => validateOpenAiKey(apiKey, model),
        encrypt: (apiKey, master) => encryptApiKey(apiKey, pollId, master),
        upsert: (encrypted, hint, status) => upsertAiKey(pollId, encrypted, hint, status),
      },
    );
  }

  revalidatePath(`/poll/${pollToken}`);
  return result;
}
