"use server";

import type { SupabaseClient } from "@supabase/supabase-js";

import {
  validateArgument,
  type ArgumentSide,
  type ArgumentValidationError,
  type ArgumentView,
} from "@/lib/arguments";
import { getParticipantIdentity } from "@/lib/display-name";
import { MAX_ARGUMENTS_PER_SIDE_PER_MEMBER } from "@/lib/limits";
import { resolveViewerRole, type ViewerRole } from "@/lib/organizer";
import { isPollEnded } from "@/lib/poll-end";
import { loadCensor } from "@/lib/censor-words";
import { consumeRateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

/*
 * Server Actions fuer Pro-/Contra-Argumente (specs/002-pro-contra-argumente,
 * contracts/server-actions.md). Bewusst OHNE revalidatePath: sonst sortierte
 * der Server die Liste nach jedem Klick neu und ein Argument spraenge unter
 * dem Finger weg (FR-023, research.md Punkt 3). Die Anzeige aktualisiert der
 * Client anhand der Rueckgabewerte.
 */

type CommonError =
  | "NAME_REQUIRED"
  | "NOT_FOUND"
  | "POLL_ENDED"
  | "BLOCKED"
  | "RATE_LIMITED"
  | "UNKNOWN";

export type AddArgumentResult =
  | { argument: ArgumentView }
  | { error: CommonError | ArgumentValidationError | "ARGUMENT_LIMIT_REACHED" };

export type SetAgreementResult =
  | { agreed: boolean; agreementCount: number }
  | { error: CommonError };

export type DeleteArgumentResult = { deleted: true } | { error: CommonError };

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Postgres-Fehlercode fuer Fremdschluessel-Verletzung: das Argument wurde
// zwischen Pruefung und Insert geloescht.
const FOREIGN_KEY_VIOLATION = "23503";

interface ActionContext {
  supabase: SupabaseClient;
  pollId: string;
  clientId: string;
  displayName: string;
  /** 004: bestimmt, ob die Limits fuer Mitglieder gelten. */
  role: ViewerRole;
}

/**
 * FR-018: ohne Anzeigenamen oder Teilnehmer-Identitaet wird nichts
 * gespeichert. Ermittelt ausserdem die Abstimmung zum Token des Links.
 */
async function resolveContext(
  pollToken: string,
): Promise<ActionContext | { error: CommonError }> {
  const { displayName, clientId } = await getParticipantIdentity(pollToken);
  if (!displayName || !clientId) {
    return { error: "NAME_REQUIRED" };
  }

  const supabase = await createClient();
  const { data: poll, error } = await supabase
    .from("polls")
    .select("id, admin_key_hash, ends_at")
    .eq("token", pollToken)
    .maybeSingle();

  if (error) {
    return { error: "UNKNOWN" };
  }
  if (!poll) {
    return { error: "NOT_FOUND" };
  }
  // 006/FR-004: nach dem Ende weder schreiben noch zustimmen noch loeschen.
  if (isPollEnded(poll.ends_at, Date.now())) {
    return { error: "POLL_ENDED" };
  }

  // 009/FR-005: Gesperrte duerfen nichts mehr eintragen.
  const { data: block } = await supabase
    .from("poll_blocks")
    .select("id")
    .eq("poll_id", poll.id)
    .eq("client_id", clientId)
    .maybeSingle();
  if (block) {
    return { error: "BLOCKED" };
  }

  const role = await resolveViewerRole(pollToken, poll.admin_key_hash);
  return { supabase, pollId: poll.id, clientId, displayName, role };
}

/** Gehoert die Option zur Abstimmung des Links? (Edge Case „fremde Option“) */
async function optionBelongsToPoll(
  context: ActionContext,
  optionId: string,
): Promise<boolean | "error"> {
  if (!UUID_PATTERN.test(optionId)) {
    return false;
  }
  const { data, error } = await context.supabase
    .from("options")
    .select("id")
    .eq("id", optionId)
    .eq("poll_id", context.pollId)
    .maybeSingle();
  if (error) {
    return "error";
  }
  return Boolean(data);
}

/** Gehoert das Argument (ueber seine Option) zur Abstimmung des Links? */
async function argumentBelongsToPoll(
  context: ActionContext,
  argumentId: string,
): Promise<boolean | "error"> {
  if (!UUID_PATTERN.test(argumentId)) {
    return false;
  }
  const { data, error } = await context.supabase
    .from("arguments")
    .select("id, options!inner(poll_id)")
    .eq("id", argumentId)
    .eq("options.poll_id", context.pollId)
    .maybeSingle();
  if (error) {
    return "error";
  }
  return Boolean(data);
}

/**
 * 004/FR-011: Hat ein Mitglied unter dieser Option schon 10 eigene Argumente
 * dieser Seite? Geloeschte zaehlen nicht, sie sind nicht mehr da.
 */
async function argumentLimitReached(
  context: ActionContext,
  optionId: string,
  side: ArgumentSide,
): Promise<boolean | "error"> {
  if (context.role !== "member") {
    return false;
  }
  const { count, error } = await context.supabase
    .from("arguments")
    .select("id", { count: "exact", head: true })
    .eq("option_id", optionId)
    .eq("created_by_client_id", context.clientId)
    .eq("side", side);
  if (error || count === null) {
    return "error";
  }
  return count >= MAX_ARGUMENTS_PER_SIDE_PER_MEMBER;
}

/**
 * US1 / FR-007–FR-009: Schreibt ein neues Argument unter eine Option.
 * 004: Mitglieder hoechstens 10 eigene Argumente je Seite und Option.
 */
export async function addArgumentAction(
  pollToken: string,
  input: { optionId: string; side: ArgumentSide | null; text: string },
): Promise<AddArgumentResult> {
  const context = await resolveContext(pollToken);
  if ("error" in context) {
    return context;
  }

  const text = String(input.text ?? "").trim();
  const validationError = validateArgument({ side: input.side, text });
  if (validationError) {
    return { error: validationError };
  }
  const side = input.side as ArgumentSide;

  if (!(await consumeRateLimit("write"))) {
    return { error: "RATE_LIMITED" };
  }

  const belongs = await optionBelongsToPoll(context, String(input.optionId));
  if (belongs === "error") {
    return { error: "UNKNOWN" };
  }
  if (!belongs) {
    return { error: "NOT_FOUND" };
  }

  const limitReached = await argumentLimitReached(context, input.optionId, side);
  if (limitReached === "error") {
    return { error: "UNKNOWN" };
  }
  if (limitReached) {
    return { error: "ARGUMENT_LIMIT_REACHED" };
  }

  const { data, error } = await context.supabase
    .from("arguments")
    .insert({
      option_id: input.optionId,
      side,
      text,
      created_by_name: context.displayName,
      created_by_client_id: context.clientId,
    })
    .select("id, created_at")
    .single();

  if (error || !data) {
    return { error: error?.code === FOREIGN_KEY_VIOLATION ? "NOT_FOUND" : "UNKNOWN" };
  }

  // 008: auch der Verfasser sieht sein Argument sofort gefiltert.
  const censor = await loadCensor(context.supabase, context.pollId);
  return {
    argument: {
      id: data.id,
      side,
      text: censor(text),
      createdByName: censor(context.displayName),
      createdAt: data.created_at,
      agreementCount: 0,
      agreedByMe: false,
      isMine: true,
    },
  };
}

/**
 * US2 / FR-013–FR-017: Setzt die eigene Zustimmung auf den gewuenschten
 * Zielzustand (idempotent statt Umschalten, research.md Punkt 2).
 */
export async function setAgreementAction(
  pollToken: string,
  input: { argumentId: string; agree: boolean },
): Promise<SetAgreementResult> {
  const context = await resolveContext(pollToken);
  if ("error" in context) {
    return context;
  }

  if (!(await consumeRateLimit("write"))) {
    return { error: "RATE_LIMITED" };
  }

  const argumentId = String(input.argumentId);
  const belongs = await argumentBelongsToPoll(context, argumentId);
  if (belongs === "error") {
    return { error: "UNKNOWN" };
  }
  if (!belongs) {
    return { error: "NOT_FOUND" };
  }

  const agree = input.agree === true;
  const { error } = agree
    ? await context.supabase
        .from("argument_agreements")
        // Unique (argument_id, client_id): eine bestehende Zustimmung ist
        // kein Fehler, es bleibt bei genau einer (FR-014).
        .upsert(
          { argument_id: argumentId, client_id: context.clientId },
          { onConflict: "argument_id,client_id", ignoreDuplicates: true },
        )
    : await context.supabase
        .from("argument_agreements")
        .delete()
        .eq("argument_id", argumentId)
        .eq("client_id", context.clientId);

  if (error) {
    return { error: error.code === FOREIGN_KEY_VIOLATION ? "NOT_FOUND" : "UNKNOWN" };
  }

  const { count, error: countError } = await context.supabase
    .from("argument_agreements")
    .select("id", { count: "exact", head: true })
    .eq("argument_id", argumentId);

  if (countError || count === null) {
    return { error: "UNKNOWN" };
  }

  return { agreed: agree, agreementCount: count };
}

/**
 * US3 / FR-010–FR-012: Loescht ein eigenes Argument samt Zustimmungen
 * (Cascade). Fremde oder schon geloeschte Argumente ergeben NOT_FOUND, damit
 * nicht erkennbar ist, ob es sie gibt.
 */
export async function deleteArgumentAction(
  pollToken: string,
  input: { argumentId: string },
): Promise<DeleteArgumentResult> {
  const context = await resolveContext(pollToken);
  if ("error" in context) {
    return context;
  }

  if (!(await consumeRateLimit("write"))) {
    return { error: "RATE_LIMITED" };
  }

  const argumentId = String(input.argumentId);
  const belongs = await argumentBelongsToPoll(context, argumentId);
  if (belongs === "error") {
    return { error: "UNKNOWN" };
  }
  if (!belongs) {
    return { error: "NOT_FOUND" };
  }

  const { data, error } = await context.supabase
    .from("arguments")
    .delete()
    .eq("id", argumentId)
    .eq("created_by_client_id", context.clientId)
    .select("id");

  if (error) {
    return { error: "UNKNOWN" };
  }
  if (!data || data.length === 0) {
    return { error: "NOT_FOUND" };
  }

  return { deleted: true };
}
