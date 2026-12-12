"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { after } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { sortArguments, type ArgumentView } from "@/lib/arguments";
import { getParticipantIdentity, persistDisplayName } from "@/lib/display-name";
import { sendJoinNotification } from "@/lib/notify";
import { MAX_OPTIONS_PER_MEMBER } from "@/lib/limits";
import { resolveViewerRole } from "@/lib/organizer";
import { checkWriteAccess, isBlocked, requireOrganizer } from "@/lib/poll-access";
import { getAiKeyRevokedNotice, getAiKeyView } from "@/lib/ai-key-store";
import type { AiKeyView } from "@/lib/ai-key-flow";
import {
  berlinLocalToUtc,
  isPollEnded,
  validateEnd,
  type EndValidationError,
} from "@/lib/poll-end";
import { consumeRateLimit } from "@/lib/rate-limit";
import { isValidEmail } from "@/lib/result-mail";
import { MAX_POLL_WORDS, normalizeWord, validateWord, type WordValidationError } from "@/lib/censor";
import { censorFor, loadCensorWords, type CensorWords } from "@/lib/censor-words";
import { sendDueResultMails } from "@/lib/result-mail-send";
import { isValidOptionText, MAX_DISPLAY_NAME_LENGTH } from "@/lib/validation";
import { sortByVoteCountDescending } from "@/lib/ranking";
import { buildSummaryText } from "@/lib/summary";
import { readLocale, type Locale } from "@/lib/i18n/config";
import { getLocale } from "@/lib/i18n/server";
import { createTranslateDeps, translateTexts } from "@/lib/text-translation";
import { normalizeSiteTitle, type SiteTitleError } from "@/lib/branding";
import { isBackgroundPreset, readBackgroundPreset, type BackgroundPreset } from "@/lib/background-presets";
import type { OrganizerDenial } from "@/lib/access-rules";
import {
  canChangeVoteVisibility,
  onlyOwnOptionIds,
  parseVoteVisibility,
  readVoteVisibility,
  votersByOption,
  type VoteVisibility,
} from "@/lib/vote-visibility";

export interface PollOption {
  id: string;
  text: string;
  createdByName: string;
  voteCount: number;
  votedByMe: boolean;
  /** 002: Pro-/Contra-Argumente, sortiert nach FR-004. */
  arguments: ArgumentView[];
  /** 009: eigener Vorschlag dieses Browsers (Hervorhebung). */
  isMine: boolean;
  /** 009: Organisator darf den Verfasser sperren. */
  canBlock: boolean;
  /** 016/FR-002: Namen der Abstimmenden - nur bei offenen Abstimmungen, sonst null. */
  voters: string[] | null;
  /** 021: Text in der Sprache des Betrachters; null/fehlend = Original zeigen. */
  textTranslated?: string | null;
}

/** 004: Rolle des aktuellen Browsers in dieser Abstimmung. */
export interface PollViewer {
  isOrganizer: boolean;
  /** Abstimmung hat einen Organisator und dieser Browser ist es nicht. */
  limitsApply: boolean;
  /** Eigene Vorschlaege dieser Teilnehmer-Identitaet (FR-009). */
  ownOptionCount: number;
  /** 009: vom Organisator gesperrt - darf nur noch lesen. */
  blocked: boolean;
}

export interface PollData {
  title: string;
  /** 019: Hauptfrage in der Sprache des Betrachters; null = Original zeigen. */
  titleTranslated: string | null;
  options: PollOption[];
  viewer: PollViewer;
  /** 006: Endzeitpunkt (ISO) oder null = kein Ende. */
  endsAt: string | null;
  /** 006: beim Laden bereits beendet (Serverzeit). */
  ended: boolean;
  /** 006: Serverzeit beim Laden (ms) - der Client gleicht seine Uhr daran ab. */
  serverNow: number;
  /** 007: nur fuer den Organisator, sonst null (FR-003). 018: Sprache der Mail. */
  organizerMail: { email: string | null; sentAt: string | null; locale: Locale } | null;
  /** 008: geltende Filterwoerter - nur fuer den Organisator, sonst leer. */
  censorWords: CensorWords;
  /** 009: nur fuer den Organisator: Gesperrte und Text zum Teilen. */
  moderation: { blocks: { id: string; name: string }[]; summaryText: string } | null;
  /** 014: OpenAI-Key nur als Hinweis/Status, nur fuer den Organisator. */
  aiKey: AiKeyView | null;
  /** 014: Notfall-Hinweis "Schluessel aus Sicherheitsgruenden entfernt" (nur Organisator). */
  aiKeyRevokedNotice: boolean;
  /** 011: Stand des eigenen Hintergrundbilds (fuer ?v=), null = keins hochgeladen. */
  backgroundVersion: string | null;
  /** 022: gewaehltes Motiv, null = keins. Ein eigenes Bild hat Vorrang. */
  backgroundPreset: BackgroundPreset | null;
  /** 016: offen oder geheim. */
  voteVisibility: VoteVisibility;
  /** 016/FR-005: nur fuer den Organisator - darf noch umgestellt werden (keine Stimme). */
  canChangeVoteVisibility: boolean;
}

export type GetPollResult = { poll: PollData } | { error: "NOT_FOUND" };

const EMPTY_UUID = "00000000-0000-0000-0000-000000000000";

/**
 * 006/FR-004: Laedt die Abstimmung zum Token fuer eine schreibende Aktion und
 * sagt, ob sie beendet ist (Serverzeit entscheidet). null = gibt es nicht.
 */
async function loadPollForWrite(pollToken: string) {
  const supabase = await createClient();
  const { data: poll } = await supabase
    .from("polls")
    .select("id, admin_key_hash, ends_at")
    .eq("token", pollToken)
    .maybeSingle();
  if (!poll) {
    return null;
  }
  return { supabase, poll, ended: isPollEnded(poll.ends_at, Date.now()) };
}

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
    .select("id, title, admin_key_hash, ends_at, organizer_email, result_mail_sent_at, vote_visibility, locale, background_preset")
    .eq("token", pollToken)
    .maybeSingle();

  if (!poll) {
    return { error: "NOT_FOUND" };
  }
  const serverNow = Date.now();

  // Hash und Client-IDs der Verfasser verlassen den Server nie - nur die
  // abgeleitete Rolle und Anzahl (004/FR-002).
  const role = await resolveViewerRole(pollToken, poll.admin_key_hash);
  // 008/FR-001: alle Texte werden fuer die Anzeige gefiltert; gespeichert
  // bleibt das Original (FR-006).
  const censorWords = await loadCensorWords(supabase, poll.id);
  const censor = censorFor(censorWords);

  const { data: options } = await supabase
    .from("options")
    .select("id, text, created_by_name, created_by_client_id, created_at")
    .eq("poll_id", poll.id)
    .order("created_at", { ascending: true });

  const optionIds = (options ?? []).map((option) => option.id);

  const { data: votes } = await supabase
    .from("votes")
    .select("option_id, client_id, display_name")
    .in("option_id", optionIds.length ? optionIds : [EMPTY_UUID]);

  // 016: bei geheimen Abstimmungen bleiben die Namen hier auf dem Server.
  const voteVisibility = readVoteVisibility(poll.vote_visibility);
  const voters = votersByOption(votes ?? [], voteVisibility, censor);

  // 002: Argumente samt Zustimmungen in einer Abfrage. Die Client-ID des
  // Verfassers verlaesst den Server nie - nur das abgeleitete isMine.
  const { data: argumentRows } = await supabase
    .from("arguments")
    .select(
      "id, option_id, side, text, created_by_name, created_by_client_id, created_at, argument_agreements(client_id)",
    )
    .in("option_id", optionIds.length ? optionIds : [EMPTY_UUID]);

  const argumentsByOption = new Map<string, ArgumentView[]>();
  for (const row of argumentRows ?? []) {
    const agreements = row.argument_agreements ?? [];
    const view: ArgumentView = {
      id: row.id,
      side: row.side === "contra" ? "contra" : "pro",
      text: censor(row.text),
      createdByName: censor(row.created_by_name),
      createdAt: row.created_at,
      agreementCount: agreements.length,
      agreedByMe: clientId
        ? agreements.some((agreement) => agreement.client_id === clientId)
        : false,
      isMine: clientId ? row.created_by_client_id === clientId : false,
      canBlock:
        role === "organizer" &&
        Boolean(row.created_by_client_id) &&
        row.created_by_client_id !== clientId,
    };
    const list = argumentsByOption.get(row.option_id) ?? [];
    list.push(view);
    argumentsByOption.set(row.option_id, list);
  }

  const enriched: PollOption[] = (options ?? []).map((option) => {
    const optionVotes = (votes ?? []).filter((v) => v.option_id === option.id);
    return {
      id: option.id,
      text: censor(option.text),
      createdByName: censor(option.created_by_name),
      voteCount: optionVotes.length,
      votedByMe: clientId
        ? optionVotes.some((v) => v.client_id === clientId)
        : false,
      arguments: sortArguments(argumentsByOption.get(option.id) ?? []),
      isMine: Boolean(clientId) && option.created_by_client_id === clientId,
      canBlock:
        role === "organizer" &&
        Boolean(option.created_by_client_id) &&
        option.created_by_client_id !== clientId,
      voters: voteVisibility === "open" ? (voters.get(option.id) ?? []) : null,
    };
  });

  const ownOptionCount = clientId
    ? (options ?? []).filter((option) => option.created_by_client_id === clientId).length
    : 0;

  const ended = isPollEnded(poll.ends_at, serverNow);
  const sortedOptions = sortByVoteCountDescending(enriched);

  const { data: background } = await supabase
    .from("poll_backgrounds")
    .select("updated_at")
    .eq("poll_id", poll.id)
    .maybeSingle();

  let moderation: PollData["moderation"] = null;
  if (role === "organizer") {
    const { data: blockRows } = await supabase
      .from("poll_blocks")
      .select("id, display_name, created_at")
      .eq("poll_id", poll.id)
      .order("created_at", { ascending: true });
    moderation = {
      blocks: (blockRows ?? []).map((row) => ({ id: row.id, name: censor(row.display_name) })),
      summaryText: buildSummaryText({
        title: censor(poll.title),
        options: sortedOptions,
        url: await buildPollUrl(pollToken),
        ended,
        at: ended && poll.ends_at ? new Date(poll.ends_at) : new Date(serverNow),
        // 018/FR-007: in der Sprache, in der der Organisator gerade schaut.
        locale: await getLocale(),
      }),
    };
  }

  // 019/021: Hauptfrage, Vorschlaege und Argumente in der Sprache des
  // Betrachters. Uebersetzt wird der gefilterte Text, damit kein gefiltertes
  // Wort ueber die Uebersetzung zurueckkommt. Namen bleiben, wie sie sind.
  const shownTitle = censor(poll.title);
  const translations = await translateTexts(
    [
      shownTitle,
      ...sortedOptions.flatMap((option) => [option.text, ...option.arguments.map((argument) => argument.text)]),
    ],
    await getLocale(),
    createTranslateDeps(supabase, poll.id, await getLocale(), (task) => after(task)),
  );
  const translatedOptions: PollOption[] = sortedOptions.map((option) => ({
    ...option,
    textTranslated: translations.get(option.text) ?? null,
    arguments: option.arguments.map((argument) => ({
      ...argument,
      textTranslated: translations.get(argument.text) ?? null,
    })),
  }));

  return {
    poll: {
      title: shownTitle,
      titleTranslated: translations.get(shownTitle) ?? null,
      options: translatedOptions,
      viewer: {
        isOrganizer: role === "organizer",
        limitsApply: role === "member",
        ownOptionCount,
        blocked: await isBlocked(supabase, poll.id, clientId),
      },
      endsAt: poll.ends_at,
      ended,
      serverNow,
      organizerMail:
        role === "organizer"
          ? { email: poll.organizer_email, sentAt: poll.result_mail_sent_at, locale: readLocale(poll.locale) }
          : null,
      // 008 (Nachtrag): die Liste sieht nur der Organisator.
      censorWords: role === "organizer" ? censorWords : { global: [], poll: [] },
      moderation,
      aiKey: role === "organizer" ? await getAiKeyView(poll.id) : null,
      aiKeyRevokedNotice: role === "organizer" ? await getAiKeyRevokedNotice(poll.id) : false,
      backgroundVersion: background ? String(Date.parse(background.updated_at)) : null,
      backgroundPreset: readBackgroundPreset(poll.background_preset),
      voteVisibility,
      canChangeVoteVisibility: role === "organizer" && canChangeVoteVisibility((votes ?? []).length),
    },
  };
}

export interface SetDisplayNameState {
  error?: "NAME_REQUIRED" | "POLL_ENDED" | "BLOCKED" | "RATE_LIMITED";
}

/**
 * Link zur Abstimmung fuer die Benachrichtigung. SITE_URL hat Vorrang, damit
 * ein manipulierter Host-Header keinen fremden Link in die Mail bringt.
 */
async function buildPollUrl(pollToken: string): Promise<string> {
  const path = `/poll/${pollToken}`;
  const siteUrl = process.env.SITE_URL?.replace(/\/+$/, "");
  if (siteUrl) {
    return `${siteUrl}${path}`;
  }

  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  const proto = headerStore.get("x-forwarded-proto") ?? "https";
  return host ? `${proto}://${host}${path}` : path;
}

/**
 * US-B2: Setzt den Anzeigenamen (+ Client-ID) fuer diese Abstimmung und
 * benachrichtigt den Organisator per E-Mail.
 */
export async function setDisplayNameAction(
  pollToken: string,
  _prevState: SetDisplayNameState,
  formData: FormData,
): Promise<SetDisplayNameState> {
  // Begrenzt, damit das Namens-Cookie unter der 4-KB-Grenze bleibt.
  const displayName = String(formData.get("displayName") ?? "")
    .trim()
    .slice(0, MAX_DISPLAY_NAME_LENGTH);

  if (!displayName) {
    return { error: "NAME_REQUIRED" };
  }

  // 006: nach dem Ende wird nichts mehr eingetragen - auch kein Name.
  const pollState = await loadPollForWrite(pollToken);
  if (pollState) {
    const { clientId } = await getParticipantIdentity(pollToken);
    const denied = await checkWriteAccess(pollState.supabase, pollState.poll, clientId);
    if (denied) {
      return { error: denied };
    }
  }

  // 005/FR-006: zaehlt als Eintrag (loest ausserdem eine E-Mail aus).
  if (!(await consumeRateLimit("write"))) {
    return { error: "RATE_LIMITED" };
  }

  await persistDisplayName(pollToken, displayName);

  // Versand erst nach der Antwort: ein langsamer oder fehlgeschlagener
  // Mail-Versand darf das Eintragen nicht verzoegern oder verhindern.
  const joinedAt = new Date();
  const pollUrl = await buildPollUrl(pollToken);
  after(async () => {
    const supabase = await createClient();
    const { data: poll, error } = await supabase
      .from("polls")
      .select("title")
      .eq("token", pollToken)
      .maybeSingle();

    // Ungueltiger Token: niemand hat sich wirklich eingetragen.
    if (!error && !poll) {
      return;
    }
    // Titel ist nur eine Zugabe - an einem DB-Fehler soll die Mail nicht
    // scheitern.
    if (error) {
      console.error("Benachrichtigung: Titel nicht lesbar", error);
    }

    await sendJoinNotification({
      displayName,
      pollTitle: poll?.title ?? "(Titel nicht verfügbar)",
      pollUrl,
      joinedAt,
    });
  });

  revalidatePath(`/poll/${pollToken}`);
  return {};
}

export interface AddOptionState {
  ok?: true;
  error?:
    | "TEXT_REQUIRED"
    | "NAME_REQUIRED"
    | "OPTION_LIMIT_REACHED"
    | "POLL_ENDED"
    | "BLOCKED"
    | "RATE_LIMITED"
    | "UNKNOWN";
}

/**
 * US-B4: Fuegt eine neue Option hinzu (FR-009/FR-010).
 * 004: Mitglieder hoechstens 8 eigene Vorschlaege je Abstimmung (FR-009,
 * FR-012); der Organisator und Abstimmungen vor 004 ohne Limit.
 */
export async function addOptionAction(
  pollToken: string,
  _prevState: AddOptionState,
  formData: FormData,
): Promise<AddOptionState> {
  const text = String(formData.get("text") ?? "").trim();
  const identity = await getParticipantIdentity(pollToken);

  if (!identity.displayName || !identity.clientId) {
    return { error: "NAME_REQUIRED" };
  }

  if (!isValidOptionText(text)) {
    return { error: "TEXT_REQUIRED" };
  }

  const pollState = await loadPollForWrite(pollToken);
  if (!pollState) {
    return { error: "TEXT_REQUIRED" };
  }
  const { supabase, poll } = pollState;
  const denied = await checkWriteAccess(supabase, poll, identity.clientId);
  if (denied) {
    return { error: denied };
  }

  if (!(await consumeRateLimit("write"))) {
    return { error: "RATE_LIMITED" };
  }

  const role = await resolveViewerRole(pollToken, poll.admin_key_hash);
  if (role === "member") {
    const { count, error: countError } = await supabase
      .from("options")
      .select("id", { count: "exact", head: true })
      .eq("poll_id", poll.id)
      .eq("created_by_client_id", identity.clientId);

    if (countError || count === null) {
      return { error: "UNKNOWN" };
    }
    if (count >= MAX_OPTIONS_PER_MEMBER) {
      return { error: "OPTION_LIMIT_REACHED" };
    }
  }

  const { error } = await supabase.from("options").insert({
    poll_id: poll.id,
    text,
    created_by_name: identity.displayName,
    created_by_client_id: identity.clientId,
  });

  if (error) {
    return { error: "UNKNOWN" };
  }

  revalidatePath(`/poll/${pollToken}`);
  return { ok: true };
}

export interface SaveVotesState {
  error?: "NAME_REQUIRED" | "POLL_ENDED" | "BLOCKED" | "RATE_LIMITED" | "UNKNOWN";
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

  const pollState = await loadPollForWrite(pollToken);
  if (!pollState) {
    return {};
  }
  const { supabase, poll } = pollState;
  const denied = await checkWriteAccess(supabase, poll, identity.clientId);
  if (denied) {
    return { error: denied };
  }

  // 005/FR-006: ein Speichern zaehlt als ein Eintrag.
  if (!(await consumeRateLimit("write"))) {
    return { error: "RATE_LIMITED" };
  }

  const { clientId, displayName } = identity;

  const { data: options } = await supabase
    .from("options")
    .select("id")
    .eq("poll_id", poll.id);

  const allOptionIds = (options ?? []).map((option) => option.id);
  // 016/FR-007: nur Vorschlaege dieser Abstimmung - fremde IDs (z. B. aus
  // einer anderen Abstimmung) werden ignoriert.
  const checkedIds = new Set(onlyOwnOptionIds(formData.getAll("optionIds").map(String), allOptionIds));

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

export interface SetVoteVisibilityState {
  ok?: true;
  error?: "VOTES_EXIST" | OrganizerDenial | "RATE_LIMITED" | "UNKNOWN";
}

/**
 * 016/FR-005: Organisator stellt zwischen offen und geheim um - nur solange
 * die Abstimmung noch keine einzige Stimme hat (der Server prueft selbst).
 */
export async function setVoteVisibilityAction(
  pollToken: string,
  _prevState: SetVoteVisibilityState,
  formData: FormData,
): Promise<SetVoteVisibilityState> {
  const voteVisibility = parseVoteVisibility(formData.get("voteVisibility"));
  const access = await requireOrganizer(pollToken, "setVoteVisibility");
  if (!access.ok) {
    return { error: access.error };
  }
  const { supabase, poll } = access;
  if (!(await consumeRateLimit("write"))) {
    return { error: "RATE_LIMITED" };
  }

  const { data: options, error: optionsError } = await supabase
    .from("options")
    .select("id")
    .eq("poll_id", poll.id);
  const optionIds = (options ?? []).map((option) => option.id);
  const { count, error: countError } = await supabase
    .from("votes")
    .select("id", { count: "exact", head: true })
    .in("option_id", optionIds.length ? optionIds : [EMPTY_UUID]);
  if (optionsError || countError || count === null) {
    return { error: "UNKNOWN" };
  }
  if (!canChangeVoteVisibility(count)) {
    return { error: "VOTES_EXIST" };
  }

  const { error } = await supabase.from("polls").update({ vote_visibility: voteVisibility }).eq("id", poll.id);
  if (error) {
    return { error: "UNKNOWN" };
  }

  revalidatePath(`/poll/${pollToken}`);
  return { ok: true };
}

export interface SetPollEndState {
  ok?: true;
  error?: EndValidationError | OrganizerDenial | "RATE_LIMITED" | "UNKNOWN";
}

/**
 * 006/US3: Der Organisator setzt, verschiebt oder entfernt das Ende oder
 * beendet die Abstimmung sofort (FR-007/FR-008). mode: "set" | "now" |
 * "clear".
 */
export async function setPollEndAction(
  pollToken: string,
  _prevState: SetPollEndState,
  formData: FormData,
): Promise<SetPollEndState> {
  const mode = String(formData.get("mode") ?? "");
  const access = await requireOrganizer(pollToken, "setPollEnd");
  if (!access.ok) {
    return { error: access.error };
  }
  const { supabase, poll } = access;

  let endsAt: string | null;
  if (mode === "now") {
    endsAt = new Date().toISOString();
  } else if (mode === "clear") {
    endsAt = null;
  } else if (mode === "set") {
    const end = berlinLocalToUtc(String(formData.get("endsAt") ?? ""));
    const validationError = validateEnd(end, new Date());
    if (validationError || !end) {
      return { error: validationError ?? "END_INVALID" };
    }
    endsAt = end.toISOString();
  } else {
    return { error: "UNKNOWN" };
  }

  if (!(await consumeRateLimit("write"))) {
    return { error: "RATE_LIMITED" };
  }

  // 007/FR-006: neues Ende = neue Ergebnis-Mail.
  const { error } = await supabase
    .from("polls")
    .update({ ends_at: endsAt, result_mail_sent_at: null, result_mail_attempts: 0 })
    .eq("id", poll.id);
  if (error) {
    return { error: "UNKNOWN" };
  }

  // 007/FR-004: bei "Jetzt beenden" sofort, nicht erst beim naechsten Cron-Lauf.
  if (mode === "now") {
    after(() => sendDueResultMails({ pollId: poll.id }));
  }

  revalidatePath(`/poll/${pollToken}`);
  return { ok: true };
}

export interface SetOrganizerEmailState {
  ok?: true;
  error?: "EMAIL_INVALID" | OrganizerDenial | "RATE_LIMITED" | "UNKNOWN";
}

/**
 * 007/US1: Organisator hinterlegt oder entfernt seine Adresse fuer die
 * Ergebnis-Mail (FR-001/FR-002). mode: "save" | "remove".
 */
export async function setOrganizerEmailAction(
  pollToken: string,
  _prevState: SetOrganizerEmailState,
  formData: FormData,
): Promise<SetOrganizerEmailState> {
  const mode = String(formData.get("mode") ?? "save");
  const email = String(formData.get("email") ?? "").trim();

  const access = await requireOrganizer(pollToken, "setOrganizerEmail");
  if (!access.ok) {
    return { error: access.error };
  }
  const { supabase, poll, ended } = access;
  if (mode === "save" && !isValidEmail(email)) {
    return { error: "EMAIL_INVALID" };
  }
  if (!(await consumeRateLimit("write"))) {
    return { error: "RATE_LIMITED" };
  }

  // 018/FR-007: die Ergebnis-Mail kommt in der Sprache, die beim Speichern eingestellt ist.
  const { error } = await supabase
    .from("polls")
    .update(mode === "remove" ? { organizer_email: null } : { organizer_email: email, locale: await getLocale() })
    .eq("id", poll.id);
  if (error) {
    return { error: "UNKNOWN" };
  }

  // Schon beendet und noch keine Mail: gleich verschicken.
  if (mode === "save" && ended) {
    after(() => sendDueResultMails({ pollId: poll.id }));
  }

  revalidatePath(`/poll/${pollToken}`);
  return { ok: true };
}

export interface SetSiteTitleState {
  ok?: true;
  error?: SiteTitleError | OrganizerDenial | "RATE_LIMITED" | "UNKNOWN";
}

/**
 * 012/US2: Organisator aendert Ueberschrift und Tab-Titel. Leer oder
 * mode "reset" = zurueck zum Standard (FR-003).
 */
export async function setSiteTitleAction(
  pollToken: string,
  _prevState: SetSiteTitleState,
  formData: FormData,
): Promise<SetSiteTitleState> {
  const mode = String(formData.get("mode") ?? "save");
  const checked = normalizeSiteTitle(mode === "reset" ? "" : String(formData.get("siteTitle") ?? ""));
  if ("error" in checked) {
    return { error: checked.error };
  }

  const access = await requireOrganizer(pollToken, "setSiteTitle");
  if (!access.ok) {
    return { error: access.error };
  }
  const { supabase, poll } = access;
  if (!(await consumeRateLimit("write"))) {
    return { error: "RATE_LIMITED" };
  }

  const { error } = await supabase.from("polls").update({ site_title: checked.value }).eq("id", poll.id);
  if (error) {
    return { error: "UNKNOWN" };
  }

  revalidatePath(`/poll/${pollToken}`, "layout");
  return { ok: true };
}

export interface SetBackgroundPresetState {
  ok?: true;
  error?: "INVALID_PRESET" | OrganizerDenial | "RATE_LIMITED" | "UNKNOWN";
}

/**
 * 022: Organisator waehlt ein vordefiniertes Hintergrundbild oder "none".
 * Ein Motiv ersetzt ein eigenes Bild (das wird geloescht), damit immer genau
 * eine Wahl gilt.
 */
export async function setBackgroundPresetAction(
  pollToken: string,
  choice: string,
): Promise<SetBackgroundPresetState> {
  if (choice !== "none" && !isBackgroundPreset(choice)) {
    return { error: "INVALID_PRESET" };
  }
  const access = await requireOrganizer(pollToken, "setBackgroundPreset");
  if (!access.ok) {
    return { error: access.error };
  }
  const { supabase, poll } = access;
  if (!(await consumeRateLimit("write"))) {
    return { error: "RATE_LIMITED" };
  }

  const preset = choice === "none" ? null : choice;
  const { error } = await supabase.from("polls").update({ background_preset: preset }).eq("id", poll.id);
  if (error) {
    return { error: "UNKNOWN" };
  }
  const { error: deleteError } = await supabase.from("poll_backgrounds").delete().eq("poll_id", poll.id);
  if (deleteError) {
    return { error: "UNKNOWN" };
  }

  revalidatePath(`/poll/${pollToken}`, "layout");
  return { ok: true };
}

export interface PollWordState {
  ok?: true;
  error?: WordValidationError | "WORD_EXISTS" | "TOO_MANY_WORDS" | OrganizerDenial | "RATE_LIMITED" | "UNKNOWN";
}

/**
 * 008/US2: Organisator ergaenzt oder entfernt ein Filterwort fuer seine
 * Abstimmung (FR-004). mode: "add" | "remove" (dann wordId).
 */
export async function setPollWordAction(
  pollToken: string,
  _prevState: PollWordState,
  formData: FormData,
): Promise<PollWordState> {
  const mode = String(formData.get("mode") ?? "add");
  const word = String(formData.get("word") ?? "").trim().replace(/\s+/g, " ");

  const access = await requireOrganizer(pollToken, "setPollWord");
  if (!access.ok) {
    return { error: access.error };
  }
  const { supabase, poll } = access;

  if (mode === "remove") {
    if (!(await consumeRateLimit("write"))) {
      return { error: "RATE_LIMITED" };
    }
    const { error } = await supabase
      .from("censor_words")
      .delete()
      .eq("id", String(formData.get("wordId") ?? ""))
      .eq("poll_id", poll.id);
    if (error) {
      return { error: "UNKNOWN" };
    }
    revalidatePath(`/poll/${pollToken}`);
    return { ok: true };
  }

  const validationError = validateWord(word);
  if (validationError) {
    return { error: validationError };
  }
  const { count, error: countError } = await supabase
    .from("censor_words")
    .select("id", { count: "exact", head: true })
    .eq("poll_id", poll.id);
  if (countError || count === null) {
    return { error: "UNKNOWN" };
  }
  if (count >= MAX_POLL_WORDS) {
    return { error: "TOO_MANY_WORDS" };
  }
  if (!(await consumeRateLimit("write"))) {
    return { error: "RATE_LIMITED" };
  }

  const { error } = await supabase
    .from("censor_words")
    .insert({ poll_id: poll.id, word, normalized: normalizeWord(word) });
  if (error) {
    return { error: error.code === "23505" ? "WORD_EXISTS" : "UNKNOWN" };
  }
  revalidatePath(`/poll/${pollToken}`);
  return { ok: true };
}
