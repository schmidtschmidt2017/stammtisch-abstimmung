import {
  accessDeniedLogEntry,
  decideOrganizerAccess,
  decideWriteAccess,
  type OrganizerDenial,
  type WriteDenial,
} from "@/lib/access-rules";
import { resolveViewerRole } from "@/lib/organizer";
import { isPollEnded } from "@/lib/poll-end";
import { createClient } from "@/lib/supabase/server";

/*
 * Gemeinsame Rechte-Pruefung fuer alle Server Actions und Routen einer
 * Abstimmung (Refactoring Uebung 16). Vorher stand dieselbe Pruefung an
 * mehreren Stellen einzeln und unterschiedlich programmiert.
 */

type Db = Awaited<ReturnType<typeof createClient>>;

export interface AccessPoll {
  id: string;
  admin_key_hash: string | null;
  ends_at: string | null;
}

export type OrganizerAccess =
  | { ok: true; supabase: Db; poll: AccessPoll; ended: boolean }
  | { ok: false; error: OrganizerDenial };

/**
 * Nur der Organisator: laedt die Abstimmung und prueft die Rolle serverseitig
 * gegen den gespeicherten Hash. Abgelehnte Versuche werden protokolliert.
 */
export async function requireOrganizer(pollToken: string, action: string): Promise<OrganizerAccess> {
  const supabase = await createClient();
  const { data: poll } = await supabase
    .from("polls")
    .select("id, admin_key_hash, ends_at")
    .eq("token", pollToken)
    .maybeSingle();
  const role = poll ? await resolveViewerRole(pollToken, poll.admin_key_hash) : null;
  const denied = decideOrganizerAccess(Boolean(poll), role);
  if (denied || !poll) {
    const reason = denied ?? "NOT_FOUND";
    console.warn(...accessDeniedLogEntry(action, reason));
    return { ok: false, error: reason };
  }
  return { ok: true, supabase, poll, ended: isPollEnded(poll.ends_at, Date.now()) };
}

/** 009/FR-005: vom Organisator gesperrt? */
export async function isBlocked(supabase: Db, pollId: string, clientId: string | null): Promise<boolean> {
  if (!clientId) return false;
  const { data } = await supabase
    .from("poll_blocks")
    .select("id")
    .eq("poll_id", pollId)
    .eq("client_id", clientId)
    .maybeSingle();
  return Boolean(data);
}

/**
 * Darf diese Person etwas eintragen? 006: nicht nach dem Ende (Serverzeit),
 * 009: nicht gesperrt. null = erlaubt.
 */
export async function checkWriteAccess(
  supabase: Db,
  poll: Pick<AccessPoll, "id" | "ends_at">,
  clientId: string | null,
): Promise<WriteDenial | null> {
  const ended = isPollEnded(poll.ends_at, Date.now());
  // Nach dem Ende ist die Sperr-Abfrage unnoetig.
  const blocked = !ended && (await isBlocked(supabase, poll.id, clientId));
  return decideWriteAccess({ ended, blocked });
}
