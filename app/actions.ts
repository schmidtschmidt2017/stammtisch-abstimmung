"use server";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import { generateToken } from "@/lib/token";
import { isValidTitle } from "@/lib/validation";

export interface CreatePollState {
  error?: "TITLE_REQUIRED" | "OPTIONS_REQUIRED" | "UNKNOWN";
}

/**
 * US-A1/US-A2: Legt eine neue Abstimmung mit Startoptionen an.
 * FR-001/FR-002: Titel 3-120 Zeichen, nicht nur Leerzeichen.
 * FR-003: mindestens 2 Startoptionen.
 * Leitet bei Erfolg direkt zu /poll/[token] weiter (US-A3).
 */
export async function createPoll(
  _prevState: CreatePollState,
  formData: FormData,
): Promise<CreatePollState> {
  const title = String(formData.get("title") ?? "").trim();
  const options = formData
    .getAll("options")
    .map((value) => String(value).trim())
    .filter((value) => value.length > 0);
  const displayName = String(formData.get("displayName") ?? "").trim() || "Organisator";

  if (!isValidTitle(title)) {
    return { error: "TITLE_REQUIRED" };
  }

  if (options.length < 2) {
    return { error: "OPTIONS_REQUIRED" };
  }

  const supabase = await createClient();
  const token = generateToken();

  const { data: poll, error: pollError } = await supabase
    .from("polls")
    .insert({ title, token })
    .select("id, token")
    .single();

  if (pollError || !poll) {
    return { error: "UNKNOWN" };
  }

  const { error: optionsError } = await supabase.from("options").insert(
    options.map((text) => ({
      poll_id: poll.id,
      text,
      created_by_name: displayName,
    })),
  );

  if (optionsError) {
    return { error: "UNKNOWN" };
  }

  redirect(`/poll/${poll.token}`);
}
