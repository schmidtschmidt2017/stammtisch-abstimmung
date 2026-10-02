"use server";

import { revalidatePath } from "next/cache";

import type { WordEditorState } from "@/components/censor-word-editor";
import { normalizeWord, validateWord } from "@/lib/censor";
import { isOperator } from "@/lib/operator";
import { consumeRateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

/** Gleicher Status wie die Wort-Eingabe (components/censor-word-editor.tsx). */
export type GlobalWordState = WordEditorState;

/**
 * 008/US3: Betreiber pflegt die Grundliste (poll_id null) - wirkt in allen
 * Abstimmungen (FR-003). mode: "add" | "remove" (dann wordId).
 */
export async function setGlobalWordAction(
  _prevState: GlobalWordState,
  formData: FormData,
): Promise<GlobalWordState> {
  if (!(await isOperator())) {
    return { error: "FORBIDDEN" };
  }
  if (!(await consumeRateLimit("write"))) {
    return { error: "RATE_LIMITED" };
  }
  const supabase = await createClient();
  const mode = String(formData.get("mode") ?? "add");

  if (mode === "remove") {
    const { error } = await supabase
      .from("censor_words")
      .delete()
      .eq("id", String(formData.get("wordId") ?? ""))
      .is("poll_id", null);
    if (error) {
      return { error: "UNKNOWN" };
    }
  } else {
    const word = String(formData.get("word") ?? "").trim().replace(/\s+/g, " ");
    const validationError = validateWord(word);
    if (validationError) {
      return { error: validationError };
    }
    const { error } = await supabase
      .from("censor_words")
      .insert({ poll_id: null, word, normalized: normalizeWord(word) });
    if (error) {
      return { error: error.code === "23505" ? "WORD_EXISTS" : "UNKNOWN" };
    }
  }

  // Die Grundliste wirkt in allen Abstimmungen.
  revalidatePath("/", "layout");
  return { ok: true };
}
