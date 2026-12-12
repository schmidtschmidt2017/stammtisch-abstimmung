"use server";

import { redirect } from "next/navigation";

import { generateAdminKey, hashAdminKey } from "@/lib/admin-key";
import { normalizeSiteTitle, type SiteTitleError } from "@/lib/branding";
import { getLocale } from "@/lib/i18n/server";
import { persistAdminKey } from "@/lib/organizer";
import { defaultOrganizerName } from "@/lib/poll-wizard";
import { berlinLocalToUtc, validateEnd, type EndValidationError } from "@/lib/poll-end";
import { consumeRateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { generateToken } from "@/lib/token";
import { isValidTitle } from "@/lib/validation";
import { parseVoteVisibility } from "@/lib/vote-visibility";

export interface CreatePollState {
  error?:
    | "TITLE_REQUIRED"
    | "OPTIONS_REQUIRED"
    | EndValidationError
    | SiteTitleError
    | "RATE_LIMITED"
    | "UNKNOWN";
}

/**
 * US-A1/US-A2: Legt eine neue Abstimmung mit Startoptionen an.
 * FR-001/FR-002: Titel 3-120 Zeichen, nicht nur Leerzeichen.
 * FR-003: mindestens 2 Startoptionen.
 * Leitet bei Erfolg direkt zu /poll/[token] weiter (US-A3).
 * 004: erzeugt den Admin-Schluessel, speichert nur seinen Hash und merkt
 * diesen Browser als Organisator (FR-001 bis FR-003).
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
  // 018: Sprache des Erstellers - fuer den Standardnamen und die Ergebnis-Mail.
  const locale = await getLocale();
  const displayName = String(formData.get("displayName") ?? "").trim() || defaultOrganizerName(locale);

  if (!isValidTitle(title)) {
    return { error: "TITLE_REQUIRED" };
  }

  if (options.length < 2) {
    return { error: "OPTIONS_REQUIRED" };
  }

  // 012/FR-001: optionale Ueberschrift (leer = Standard).
  const siteTitle = normalizeSiteTitle(String(formData.get("siteTitle") ?? ""));
  if ("error" in siteTitle) {
    return { error: siteTitle.error };
  }

  // 006/FR-001/FR-002: optionales Ende in deutscher Zeit.
  const endsAtInput = String(formData.get("endsAt") ?? "").trim();
  let endsAt: string | null = null;
  if (endsAtInput) {
    const end = berlinLocalToUtc(endsAtInput);
    const endError = validateEnd(end, new Date());
    if (endError || !end) {
      return { error: endError ?? "END_INVALID" };
    }
    endsAt = end.toISOString();
  }

  // 016/FR-001: offen oder geheim, Standard offen.
  const voteVisibility = parseVoteVisibility(formData.get("voteVisibility"));

  // 005/FR-005: hoechstens 5 neue Abstimmungen je IP und Stunde.
  if (!(await consumeRateLimit("poll_create"))) {
    return { error: "RATE_LIMITED" };
  }

  const supabase = await createClient();
  const token = generateToken();
  const adminKey = generateAdminKey();

  const { data: poll, error: pollError } = await supabase
    .from("polls")
    .insert({
      title,
      token,
      admin_key_hash: hashAdminKey(adminKey),
      ends_at: endsAt,
      site_title: siteTitle.value,
      vote_visibility: voteVisibility,
      locale,
    })
    .select("id, token")
    .single();

  if (pollError || !poll) {
    return { error: "UNKNOWN" };
  }

  // Startvorschlaege ohne created_by_client_id: sie zaehlen fuer niemanden
  // zum Limit (004/FR-010).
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

  await persistAdminKey(poll.token, adminKey);

  redirect(`/poll/${poll.token}`);
}
