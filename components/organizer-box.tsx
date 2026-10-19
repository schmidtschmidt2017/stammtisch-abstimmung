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

/**
 * 004/US1: Nur fuer den Organisator - Kennzeichnung und Admin-Link mit
 * Warnhinweis (FR-007). Wird Mitgliedern nie gerendert (FR-008).
 */
export function OrganizerBox({
  pollToken,
  adminKey,
  endsAt,
  mail,
  pollWords,
  moderation,
  ended,
  censorWords,
  hasBackground,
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
  mail: { email: string | null; sentAt: string | null };
  /** 008: eigene Filterwoerter dieser Abstimmung. */
  pollWords: CensorWordEntry[];
  /** 009: Text zum Teilen, Gesperrte. */
  moderation: { blocks: { id: string; name: string }[]; summaryText: string };
  ended: boolean;
  /** 008: geltende Liste (Grundliste + eigene), unauffaellig unter dem Editor. */
  censorWords: CensorWords;
  /** 011: eigenes Hintergrundbild vorhanden. */
  hasBackground: boolean;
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
  return (
    <section
      aria-labelledby="organizer-heading"
      className="mt-4 rounded-md bg-paper p-3 ring-1 ring-accent"
    >
      <p className="inline-block rounded-full bg-accent px-2.5 py-0.5 text-xs font-bold text-on-accent">
        Du bist Organisator
      </p>
      <h2 id="organizer-heading" className="mt-2 text-sm font-bold text-ink">
        Admin-Link
      </h2>
      <CopyLinkButton
        pollToken={pollToken}
        path={`/poll/${pollToken}/admin/${adminKey}`}
        label="Admin-Link"
      />
      <p className="mt-2 text-xs text-inkmute">
        Mit diesem Link bist du auf jedem Gerät Organisator. Teile ihn nicht –
        nur den Teilnahme-Link oben.
      </p>
      <ShareSummary text={moderation.summaryText} ended={ended} />
      <VoteVisibilityForm pollToken={pollToken} voteVisibility={voteVisibility} canChange={canChangeVoteVisibility} />
      <PollEndForm pollToken={pollToken} endsAt={endsAt} />
      <PollMailForm pollToken={pollToken} endsAt={endsAt} mail={mail} />
      <AiKeyForm pollToken={pollToken} aiKey={aiKey} revokedNotice={aiKeyRevokedNotice} />
      <HelpBox pollToken={pollToken} hasKey={aiKey !== null} />
      <div className="mt-4 border-t border-rule pt-3">
        <CensorWordEditor
          action={setPollWordAction.bind(null, pollToken)}
          words={pollWords}
          title="Eigene Filterwörter (optional)"
          hint="Zusätzlich zur Grundliste werden diese Wörter in deiner Abstimmung nur mit Sternchen angezeigt. Zum Entfernen auf ein Wort tippen."
        />
        <CensorWordsList words={censorWords} />
      </div>
      <BlockedList pollToken={pollToken} blocks={moderation.blocks} />
      <SiteTitleForm pollToken={pollToken} siteTitle={siteTitle} />
      <ImageUpload pollToken={pollToken} kind="logo" hasImage={hasLogo} />
      <ImageUpload pollToken={pollToken} kind="hintergrund" hasImage={hasBackground} />
    </section>
  );
}
