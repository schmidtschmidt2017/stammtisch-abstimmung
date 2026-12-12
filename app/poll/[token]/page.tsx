import Link from "next/link";

import { Card } from "@/components/ui/card";
import { DisplayNameDialog } from "@/components/display-name-dialog";
import { OptionAddForm } from "@/components/option-add-form";
import { OptionList } from "@/components/option-list";
import { CopyLinkButton } from "@/components/copy-link-button";
import { OrganizerBox } from "@/components/organizer-box";
import { BlockedNotice, PollEndNotice, PollStatusProvider } from "@/components/poll-status";
import { PollResultSummary } from "@/components/poll-result-summary";
import { AutoRefresh } from "@/components/auto-refresh";
import { PollBackground } from "@/components/poll-background";
import { backgroundChoice, backgroundUrl } from "@/lib/background-presets";
import { AiSummaryButton } from "@/components/ai-summary-button";
import { getParticipantIdentity } from "@/lib/display-name";
import { getAdminKey } from "@/lib/organizer";
import { getPollBranding } from "@/lib/poll-branding";
import { getRequestMessages } from "@/lib/i18n/server";
import { pickTranslation } from "@/lib/translation-view";

import { getPoll } from "./actions";

/** 014/FR-009: KI-Zusammenfassung mit n8n + OpenAI-Fallback braucht bis zu 50 s. */
export const maxDuration = 60;

export default async function PollPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ admin?: string | string[] }>;
}) {
  const { token } = await params;
  const { admin } = await searchParams;
  const identity = await getParticipantIdentity(token);
  const result = await getPoll(token, identity.clientId);
  const t = await getRequestMessages();

  if ("error" in result) {
    return (
      <Card>
        <h1 className="text-xl font-bold text-ink">{t.poll.notFoundTitle}</h1>
        <p className="mt-1 text-sm text-inkmute">
          {t.poll.notFoundText}
        </p>
      </Card>
    );
  }

  const { poll } = result;
  const { viewer } = poll;
  // 019: Hauptfrage in der gewaehlten Sprache, das Original klein darunter.
  const heading = pickTranslation(poll.title, poll.titleTranslated);
  // Den Klartext-Schluessel gibt es nur fuer einen erkannten Organisator
  // (004/FR-008) - getPoll hat ihn eben gegen den Hash geprueft.
  const adminKey = viewer.isOrganizer ? await getAdminKey(token) : null;
  // 012: schon fuer die Kopfzeile geladen (cache), hier fuer die Steuerung.
  const branding = await getPollBranding(token);
  const background = backgroundUrl(token, poll.backgroundVersion, poll.backgroundPreset);

  return (
    <PollStatusProvider endsAt={poll.endsAt} serverNow={poll.serverNow} blocked={viewer.blocked}>
    <Card>
      {/* 010: Stand alle 20 s neu holen, solange sichtbar */}
      <AutoRefresh />
      {/* 011/022: eigenes Bild oder gewaehltes Motiv; sonst kein Hintergrund */}
      {background && <PollBackground url={background} />}
      {admin === "ungueltig" && !viewer.isOrganizer && (
        <p
          role="alert"
          className="mb-4 rounded-md bg-soft p-3 text-sm font-medium text-red-700 ring-1 ring-rule"
        >
          {t.poll.adminInvalid}{" "}
          <Link href={`/poll/${token}`} className="underline hover:text-ink">
            {t.poll.toPoll}
          </Link>
        </p>
      )}

      <p className="text-xs font-bold uppercase tracking-wide text-accent">
        {t.common.pollEyebrow}
      </p>
      <h1 className="mt-1 break-words text-2xl font-bold text-ink">{heading.shown}</h1>
      {heading.original && (
        <p lang="" className="mt-1 break-words text-xs text-inkmute">
          {t.common.titleOriginal} {heading.original}
        </p>
      )}

      <PollEndNotice serverNow={poll.serverNow} />
      {/* 009/US1: Zusammenfassung fuer alle nach dem Ende */}
      {poll.ended && <PollResultSummary options={poll.options} />}
      <BlockedNotice />

      {/* Teilnahme-Link zum Teilen nur fuer den Organisator (2026-09-29).
          020: mit Organisator-Bereich steht er dort in Schritt 1 "Teilen". */}
      {viewer.isOrganizer && !(adminKey && poll.moderation) && (
        <section aria-labelledby="participation-link-heading" className="mt-4">
          <h2 id="participation-link-heading" className="text-sm font-bold text-ink">
            {t.poll.participationLink}
          </h2>
          <p className="mt-1 text-xs text-inkmute">{t.poll.participationHint}</p>
          <CopyLinkButton pollToken={token} />
        </section>
      )}

      {adminKey && poll.moderation && (
        <OrganizerBox
          pollToken={token}
          adminKey={adminKey}
          endsAt={poll.endsAt}
          mail={poll.organizerMail ?? { email: null, sentAt: null, locale: "de" }}
          pollWords={poll.censorWords.poll}
          moderation={poll.moderation}
          ended={poll.ended}
          censorWords={poll.censorWords}
          hasBackground={Boolean(poll.backgroundVersion)}
          backgroundChoice={backgroundChoice(poll.backgroundVersion, poll.backgroundPreset)}
          aiKey={poll.aiKey}
          aiKeyRevokedNotice={poll.aiKeyRevokedNotice}
          siteTitle={branding.customTitle}
          voteVisibility={poll.voteVisibility}
          canChangeVoteVisibility={poll.canChangeVoteVisibility}
          hasLogo={Boolean(branding.logoVersion)}
        />
      )}

      {/* 006/FR-005: nach dem Ende alles ohne Namensabfrage ansehen. */}
      {!identity.displayName && !poll.ended ? (
        <DisplayNameDialog pollToken={token} voteVisibility={poll.voteVisibility} />
      ) : (
        <>
          {/* 013: KI-Zusammenfassung ueber n8n, fuer alle Teilnehmer */}
          <AiSummaryButton pollToken={token} />
          <OptionList
            pollToken={token}
            options={poll.options}
            limitsApply={viewer.limitsApply}
            isOrganizer={viewer.isOrganizer}
            voteVisibility={poll.voteVisibility}
          />
          <OptionAddForm
            pollToken={token}
            limitsApply={viewer.limitsApply}
            ownOptionCount={viewer.ownOptionCount}
          />
        </>
      )}

    </Card>
    </PollStatusProvider>
  );
}
