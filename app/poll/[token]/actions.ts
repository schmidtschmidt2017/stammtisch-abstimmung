"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { getParticipantIdentity, persistDisplayName } from "@/lib/display-name";
import { isValidOptionText } from "@/lib/validation";
import { sortByVoteCountDescending } from "@/lib/ranking";

export interface PollOption {
  id: string;
  text: string;
  createdByName: string;
  voteCount: number;
  votedByMe: boolean;
}

export interface PollData {
  title: string;
  options: PollOption[];
}

export type GetPollResult = { poll: PollData } | { error: "NOT_FOUND" };

const EMPTY_UUID = "00000000-0000-0000-0000-000000000000";

/**
 * US-B1/US-B3/US-E1: Laedt Titel, Optionen (mit Ersteller-Name und
 * Stimmenzahl) und sortiert absteigend nach Stimmenzahl (FR-013).
 */
export async function getPoll(
  pollToken: string,
  clientId: string | null,
): Promise<GetPollResult> {
  const supabase = await createClient();

  const { data: poll } = await supabase
    .from("polls")
    .select("id, title")
    .eq("token", pollToken)
    .maybeSingle();

  if (!poll) {
    return { error: "NOT_FOUND" };
  }

  const { data: options } = await supabase
    .from("options")
    .select("id, text, created_by_name, created_at")
    .eq("poll_id", poll.id)
    .order("created_at", { ascending: true });

  const optionIds = (options ?? []).map((option) => option.id);

  const { data: votes } = await supabase
    .from("votes")
    .select("option_id, client_id")
    .in("option_id", optionIds.length ? optionIds : [EMPTY_UUID]);

  const enriched: PollOption[] = (options ?? []).map((option) => {
    const optionVotes = (votes ?? []).filter((v) => v.option_id === option.id);
    return {
      id: option.id,
      text: option.text,
      createdByName: option.created_by_name,
      voteCount: optionVotes.length,
      votedByMe: clientId
        ? optionVotes.some((v) => v.client_id === clientId)
        : false,
    };
  });

  return {
    poll: { title: poll.title, options: sortByVoteCountDescending(enriched) },
  };
}

export interface SetDisplayNameState {
  error?: "NAME_REQUIRED";
}

/**
 * US-B2: Setzt den Anzeigenamen (+ Client-ID) fuer diese Abstimmung.
 */
export async function setDisplayNameAction(
  pollToken: string,
  _prevState: SetDisplayNameState,
  formData: FormData,
): Promise<SetDisplayNameState> {
  const displayName = String(formData.get("displayName") ?? "").trim();

  if (!displayName) {
    return { error: "NAME_REQUIRED" };
  }

  await persistDisplayName(pollToken, displayName);
  revalidatePath(`/poll/${pollToken}`);
  return {};
}

export interface AddOptionState {
  error?: "TEXT_REQUIRED" | "NAME_REQUIRED" | "UNKNOWN";
}

/**
 * US-B4: Fuegt eine neue Option hinzu (FR-009/FR-010).
 */
export async function addOptionAction(
  pollToken: string,
  _prevState: AddOptionState,
  formData: FormData,
): Promise<AddOptionState> {
  const text = String(formData.get("text") ?? "").trim();
  const identity = await getParticipantIdentity(pollToken);

  if (!identity.displayName) {
    return { error: "NAME_REQUIRED" };
  }

  if (!isValidOptionText(text)) {
    return { error: "TEXT_REQUIRED" };
  }

  const supabase = await createClient();
  const { data: poll } = await supabase
    .from("polls")
    .select("id")
    .eq("token", pollToken)
    .maybeSingle();

  if (!poll) {
    return { error: "TEXT_REQUIRED" };
  }

  const { error } = await supabase.from("options").insert({
    poll_id: poll.id,
    text,
    created_by_name: identity.displayName,
  });

  if (error) {
    return { error: "UNKNOWN" };
  }

  revalidatePath(`/poll/${pollToken}`);
  return {};
}

export interface SaveVotesState {
  error?: "NAME_REQUIRED" | "UNKNOWN";
}

/**
 * US-D1/US-D2: Gleicht die aktivierten Checkboxen mit den gespeicherten
 * Stimmen ab - fehlende werden ergaenzt (FR-011), entfernte geloescht
 * (FR-012).
 */
export async function saveVotesAction(
  pollToken: string,
  _prevState: SaveVotesState,
  formData: FormData,
): Promise<SaveVotesState> {
  const identity = await getParticipantIdentity(pollToken);

  if (!identity.displayName || !identity.clientId) {
    return { error: "NAME_REQUIRED" };
  }

  const { clientId, displayName } = identity;
  const supabase = await createClient();

  const { data: poll } = await supabase
    .from("polls")
    .select("id")
    .eq("token", pollToken)
    .maybeSingle();

  if (!poll) {
    return {};
  }

  const { data: options } = await supabase
    .from("options")
    .select("id")
    .eq("poll_id", poll.id);

  const allOptionIds = (options ?? []).map((option) => option.id);
  const checkedIds = new Set(formData.getAll("optionIds").map(String));

  const { data: existingVotes } = await supabase
    .from("votes")
    .select("option_id")
    .eq("client_id", clientId)
    .in("option_id", allOptionIds.length ? allOptionIds : [EMPTY_UUID]);

  const existingIds = new Set(
    (existingVotes ?? []).map((vote) => vote.option_id),
  );

  const toInsert = [...checkedIds].filter((id) => !existingIds.has(id));
  const toDelete = [...existingIds].filter((id) => !checkedIds.has(id));

  if (toInsert.length > 0) {
    const { error } = await supabase.from("votes").insert(
      toInsert.map((optionId) => ({
        option_id: optionId,
        client_id: clientId,
        display_name: displayName,
      })),
    );
    if (error) {
      return { error: "UNKNOWN" };
    }
  }

  if (toDelete.length > 0) {
    const { error } = await supabase
      .from("votes")
      .delete()
      .eq("client_id", clientId)
      .in("option_id", toDelete);
    if (error) {
      return { error: "UNKNOWN" };
    }
  }

  revalidatePath(`/poll/${pollToken}`);
  return {};
}
