import type { SupabaseClient } from "@supabase/supabase-js";

import { sendEmail } from "@/lib/email";
import { loadCensor } from "@/lib/censor-words";
import { readLocale } from "@/lib/i18n/config";
import { buildResultEmail, type ResultOption } from "@/lib/result-mail";
import { createClient } from "@/lib/supabase/server";
import { readVoteVisibility, votersByOption, type VoteVisibility } from "@/lib/vote-visibility";

/**
 * 007: Faellige Ergebnis-Mails verschicken (FR-004, FR-007). Aufgerufen vom
 * Cron-Endpunkt und direkt nach "Jetzt beenden". Nur serverseitig.
 */

const MAX_ATTEMPTS = 5;
const EMPTY_UUID = "00000000-0000-0000-0000-000000000000";

function pollUrl(token: string): string {
  const site = (process.env.SITE_URL || "https://vegans.vercel.app").replace(/\/+$/, "");
  return `${site}/poll/${token}`;
}

async function loadOptions(
  supabase: SupabaseClient,
  pollId: string,
  visibility: VoteVisibility,
): Promise<ResultOption[]> {
  const { data: options, error } = await supabase
    .from("options")
    .select("id, text, created_by_name, created_at")
    .eq("poll_id", pollId)
    .order("created_at", { ascending: true });
  if (error) {
    throw error;
  }
  const ids = (options ?? []).map((option) => option.id);
  const inIds = ids.length ? ids : [EMPTY_UUID];

  const [{ data: votes, error: votesError }, { data: args, error: argsError }] = await Promise.all([
    supabase.from("votes").select("option_id, display_name").in("option_id", inIds),
    supabase
      .from("arguments")
      .select("option_id, side, text, created_by_name, argument_agreements(id)")
      .in("option_id", inIds),
  ]);
  if (votesError || argsError) {
    throw votesError ?? argsError;
  }

  // 016/FR-006: Namen der Abstimmenden nur bei offenen Abstimmungen.
  const voters = votersByOption(votes ?? [], visibility, (name) => name);

  return (options ?? []).map((option) => ({
    voters: voters.get(option.id),
    text: option.text,
    createdByName: option.created_by_name,
    voteCount: (votes ?? []).filter((vote) => vote.option_id === option.id).length,
    arguments: (args ?? [])
      .filter((argument) => argument.option_id === option.id)
      .map((argument) => ({
        side: argument.side === "contra" ? "contra" : "pro",
        text: argument.text,
        createdByName: argument.created_by_name,
        agreementCount: (argument.argument_agreements ?? []).length,
      })),
  }));
}

/**
 * Merkt faellige Abstimmungen atomar vor (nur eine Mail je Ende, auch bei
 * gleichzeitigen Laeufen) und verschickt sie. Schlaegt der Versand fehl,
 * wird die Vormerkung zurueckgenommen und der Versuch gezaehlt.
 */
export async function sendDueResultMails({ pollId }: { pollId?: string } = {}) {
  const supabase = await createClient();
  const now = new Date().toISOString();

  let claim = supabase
    .from("polls")
    .update({ result_mail_sent_at: now })
    .is("result_mail_sent_at", null)
    .not("organizer_email", "is", null)
    .lte("ends_at", now)
    .lt("result_mail_attempts", MAX_ATTEMPTS);
  if (pollId) {
    claim = claim.eq("id", pollId);
  }
  const { data: claimed, error } = await claim.select(
    "id, token, title, ends_at, organizer_email, result_mail_attempts, vote_visibility, locale",
  );
  if (error) {
    console.error("Ergebnis-Mails: Vormerken fehlgeschlagen", error);
    return { claimed: 0, sent: 0 };
  }

  let sent = 0;
  for (const poll of claimed ?? []) {
    let ok = false;
    try {
      // 008/FR-001: auch die Mail zeigt Filterwoerter nur mit Sternchen.
      const censor = await loadCensor(supabase, poll.id);
      const visibility = readVoteVisibility(poll.vote_visibility);
      const options = (await loadOptions(supabase, poll.id, visibility)).map((option) => ({
        ...option,
        voters: option.voters?.map(censor),
        text: censor(option.text),
        createdByName: censor(option.createdByName),
        arguments: option.arguments.map((argument) => ({
          ...argument,
          text: censor(argument.text),
          createdByName: censor(argument.createdByName),
        })),
      }));
      const email = buildResultEmail({
        title: censor(poll.title),
        endsAt: new Date(poll.ends_at),
        url: pollUrl(poll.token),
        options,
      }, readLocale(poll.locale));
      ok = (await sendEmail({ to: poll.organizer_email, ...email })).sent;
    } catch (loadError) {
      console.error("Ergebnis-Mails: Ergebnis nicht ladbar", loadError);
    }

    if (ok) {
      sent += 1;
      continue;
    }
    const attempts = poll.result_mail_attempts + 1;
    await supabase
      .from("polls")
      .update({ result_mail_sent_at: null, result_mail_attempts: attempts })
      .eq("id", poll.id);
    console.error(
      `Ergebnis-Mail fuer ${poll.id} nicht verschickt (Versuch ${attempts}/${MAX_ATTEMPTS})`,
    );
  }

  return { claimed: (claimed ?? []).length, sent };
}
