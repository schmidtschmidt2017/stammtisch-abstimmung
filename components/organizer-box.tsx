import { BackgroundPicker } from "@/components/background-picker";
import type { BackgroundChoice } from "@/lib/background-presets";
import { CopyLinkButton } from "@/components/copy-link-button";
import { PollEndForm } from "@/components/poll-end-form";
import { PollMailForm } from "@/components/poll-mail-form";
import { AiKeyForm } from "@/components/ai-key-form";
import { HelpBox } from "@/components/help-box";
import type { AiKeyView } from "@/lib/ai-key-flow";
import { CensorWordEditor } from "@/components/censor-word-editor";
import { setPollWordAction } from "@/app/poll/[token]/actions";
import type { CensorWordEntry } from "@/lib/censor-words";
import { ShareSummary } from "@/components/share-summary";
import { BlockedList } from "@/components/blocked-list";
import { ImageUpload } from "@/components/image-upload";
import { SiteTitleForm } from "@/components/site-title-form";
import { VoteVisibilityForm } from "@/components/vote-visibility-form";
import type { VoteVisibility } from "@/lib/vote-visibility";
import { CensorWordsList } from "@/components/censor-words-list";
import type { CensorWords } from "@/lib/censor-words";
import type { Locale } from "@/lib/i18n/config";
import { getRequestMessages } from "@/lib/i18n/server";
import { OrganizerSteps } from "@/components/organizer-steps";

/**
 * 004/US1: Nur fuer den Organisator - Kennzeichnung und Admin-Link mit
 * Warnhinweis (FR-007). Wird Mitgliedern nie gerendert (FR-008).
 * 020: Inhalte in fuenf Schritten: Teilen, Ablauf, Aussehen, Moderation, KI & Hilfe.
 */
export async function OrganizerBox({
  pollToken,
  adminKey,
  endsAt,
  mail,
  pollWords,
  moderation,
  ended,
  censorWords,
  hasBackground,
  backgroundChoice,
  siteTitle,
  hasLogo,
  aiKey,
  aiKeyRevokedNotice,
  voteVisibility,
  canChangeVoteVisibility,
}: {
  pollToken: string;
  adminKey: string;
  /** 006: aktuelles Ende fuer die Steuerung. */
  endsAt: string | null;
  /** 007: hinterlegte Adresse und Versandstatus. */
  mail: { email: string | null; sentAt: string | null; locale: Locale };
  /** 008: eigene Filterwoerter dieser Abstimmung. */
  pollWords: CensorWordEntry[];
  /** 009: Text zum Teilen, Gesperrte. */
  moderation: { blocks: { id: string; name: string }[]; summaryText: string };
  ended: boolean;
  /** 008: geltende Liste (Grundliste + eigene), unauffaellig unter dem Editor. */
  censorWords: CensorWords;
  /** 011: eigenes Hintergrundbild vorhanden. */
  hasBackground: boolean;
  /** 022: aktuelle Wahl (eigenes Bild, Motiv oder keins). */
  backgroundChoice: BackgroundChoice;
  /** 012: eigene Ueberschrift (null = Standard) und eigenes Logo vorhanden. */
  siteTitle: string | null;
  hasLogo: boolean;
  /** 014: Hinweis und Status des OpenAI-Keys, null = keiner. */
  aiKey: AiKeyView | null;
  aiKeyRevokedNotice: boolean;
  /** 016: offen/geheim und ob noch umgestellt werden darf (keine Stimme). */
  voteVisibility: VoteVisibility;
  canChangeVoteVisibility: boolean;
}) {
  const messages = await getRequestMessages();
  const t = messages.organizer;
  return (
    <section
      aria-labelledby="organizer-heading"
      className="mt-4 rounded-md bg-paper p-3 ring-1 ring-accent"
    >
      <h2
        id="organizer-heading"
        className="inline-block rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-on-accent"
      >
        {t.badge}
      </h2>
      {/* 020: in Schritten wie beim Erstellen (specs/020-verwaltung-in-schritten) */}
      <OrganizerSteps
        pollToken={pollToken}
        panels={{
          share: (
            <>
              <div className="mt-4 border-t border-rule pt-3">
                <h4 className="text-sm font-bold text-ink">{messages.poll.participationLink}</h4>
                <p className="mt-1 text-xs text-inkmute">{messages.poll.participationHint}</p>
                <CopyLinkButton pollToken={pollToken} />
              </div>
              <div className="mt-4 border-t border-rule pt-3">
                <h4 className="text-sm font-bold text-ink">{t.adminLink}</h4>
                <CopyLinkButton
                  pollToken={pollToken}
                  path={`/poll/${pollToken}/admin/${adminKey}`}
                  label={t.adminLink}
                />
                <p className="mt-2 text-xs text-inkmute">{t.adminHint}</p>
              </div>
              <ShareSummary text={moderation.summaryText} ended={ended} />
            </>
          ),
          rules: (
            <>
              <VoteVisibilityForm pollToken={pollToken} voteVisibility={voteVisibility} canChange={canChangeVoteVisibility} />
              <PollEndForm pollToken={pollToken} endsAt={endsAt} />
              <PollMailForm pollToken={pollToken} endsAt={endsAt} mail={mail} />
            </>
          ),
          look: (
            <>
              <SiteTitleForm pollToken={pollToken} siteTitle={siteTitle} />
              <ImageUpload pollToken={pollToken} kind="logo" hasImage={hasLogo} />
              <BackgroundPicker pollToken={pollToken} choice={backgroundChoice} hasUpload={hasBackground} />
            </>
          ),
          moderation: (
            <>
              <div className="mt-4 border-t border-rule pt-3">
                <CensorWordEditor
                  action={setPollWordAction.bind(null, pollToken)}
                  words={pollWords}
                  title={t.ownWordsTitle}
                  hint={t.ownWordsHint}
                  headingLevel={4}
                />
                <CensorWordsList words={censorWords} />
              </div>
              <BlockedList pollToken={pollToken} blocks={moderation.blocks} />
            </>
          ),
          ai: (
            <>
              <AiKeyForm pollToken={pollToken} aiKey={aiKey} revokedNotice={aiKeyRevokedNotice} />
              <HelpBox pollToken={pollToken} hasKey={aiKey !== null} />
            </>
          ),
        }}
      />
    </section>
  );
}
