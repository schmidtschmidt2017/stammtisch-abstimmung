"use server";

import { revalidatePath } from "next/cache";

import { getParticipantIdentity } from "@/lib/display-name";
import { resolveViewerRole } from "@/lib/organizer";
import { consumeRateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

/*
 * Moderation durch den Organisator (specs/009-teilen-moderation, FR-003/
 * FR-004). Jede Action prueft die Rolle serverseitig; Browser-Kennungen der
 * Verfasser verlassen den Server nie. Auch nach dem Ende erlaubt (Spam aus
 * dem Ergebnis entfernen).
 */

export type ModerationResult =
  | { ok: true }
  | { error: "FORBIDDEN" | "NOT_FOUND" | "CANNOT_BLOCK" | "RATE_LIMITED" | "UNKNOWN" };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function organizerContext(pollToken: string) {
  const supabase = await createClient();
  const { data: poll } = await supabase
    .from("polls")
    .select("id, admin_key_hash")
    .eq("token", pollToken)
    .maybeSingle();
  if (!poll || (await resolveViewerRole(pollToken, poll.admin_key_hash)) !== "organizer") {
    return null;
  }
  return { supabase, pollId: poll.id as string };
}

/** Vorschlag samt Stimmen und Argumenten loeschen (Cascade). */
export async function deleteOptionAction(
  pollToken: string,
  input: { optionId: string },
): Promise<ModerationResult> {
  const context = await organizerContext(pollToken);
  if (!context) return { error: "FORBIDDEN" };
  if (!UUID_PATTERN.test(String(input.optionId))) return { error: "NOT_FOUND" };
  if (!(await consumeRateLimit("write"))) return { error: "RATE_LIMITED" };

  const { data, error } = await context.supabase
    .from("options")
    .delete()
    .eq("id", input.optionId)
    .eq("poll_id", context.pollId)
    .select("id");
  if (error) return { error: "UNKNOWN" };
  if (!data?.length) return { error: "NOT_FOUND" };

  revalidatePath(`/poll/${pollToken}`);
  return { ok: true };
}

/** Beliebiges Argument dieser Abstimmung loeschen. */
export async function moderateDeleteArgumentAction(
  pollToken: string,
  input: { argumentId: string },
): Promise<ModerationResult> {
  const context = await organizerContext(pollToken);
  if (!context) return { error: "FORBIDDEN" };
  if (!UUID_PATTERN.test(String(input.argumentId))) return { error: "NOT_FOUND" };
  if (!(await consumeRateLimit("write"))) return { error: "RATE_LIMITED" };

  const { data: row } = await context.supabase
    .from("arguments")
    .select("id, options!inner(poll_id)")
    .eq("id", input.argumentId)
    .eq("options.poll_id", context.pollId)
    .maybeSingle();
  if (!row) return { error: "NOT_FOUND" };

  const { error } = await context.supabase.from("arguments").delete().eq("id", input.argumentId);
  if (error) return { error: "UNKNOWN" };
  return { ok: true };
}

/**
 * Verfasser eines Vorschlags oder Arguments sperren. Die Kennung wird hier
 * aus dem Beitrag gelesen und nie ausgeliefert. Startvorschlaege ohne
 * Kennung und eigene Beitraege des Organisators lassen sich nicht sperren.
 */
export async function blockAuthorAction(
  pollToken: string,
  input: { kind: "option" | "argument"; id: string },
): Promise<ModerationResult> {
  const context = await organizerContext(pollToken);
  if (!context) return { error: "FORBIDDEN" };
  if (!UUID_PATTERN.test(String(input.id))) return { error: "NOT_FOUND" };

  const author =
    input.kind === "option"
      ? (
          await context.supabase
            .from("options")
            .select("created_by_client_id, created_by_name")
            .eq("id", input.id)
            .eq("poll_id", context.pollId)
            .maybeSingle()
        ).data
      : (
          await context.supabase
            .from("arguments")
            .select("created_by_client_id, created_by_name, options!inner(poll_id)")
            .eq("id", input.id)
            .eq("options.poll_id", context.pollId)
            .maybeSingle()
        ).data;
  if (!author) return { error: "NOT_FOUND" };

  const { clientId: organizerClientId } = await getParticipantIdentity(pollToken);
  if (!author.created_by_client_id || author.created_by_client_id === organizerClientId) {
    return { error: "CANNOT_BLOCK" };
  }
  if (!(await consumeRateLimit("write"))) return { error: "RATE_LIMITED" };

  const { error } = await context.supabase.from("poll_blocks").upsert(
    {
      poll_id: context.pollId,
      client_id: author.created_by_client_id,
      display_name: author.created_by_name,
    },
    { onConflict: "poll_id,client_id", ignoreDuplicates: true },
  );
  if (error) return { error: "UNKNOWN" };

  revalidatePath(`/poll/${pollToken}`);
  return { ok: true };
}

/** Sperre wieder aufheben. */
export async function unblockAction(
  pollToken: string,
  input: { blockId: string },
): Promise<ModerationResult> {
  const context = await organizerContext(pollToken);
  if (!context) return { error: "FORBIDDEN" };
  if (!UUID_PATTERN.test(String(input.blockId))) return { error: "NOT_FOUND" };
  if (!(await consumeRateLimit("write"))) return { error: "RATE_LIMITED" };

  const { error } = await context.supabase
    .from("poll_blocks")
    .delete()
    .eq("id", input.blockId)
    .eq("poll_id", context.pollId);
  if (error) return { error: "UNKNOWN" };

  revalidatePath(`/poll/${pollToken}`);
  return { ok: true };
}
