"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { unblockAction } from "@/app/poll/[token]/moderation-actions";
import { useMessages } from "@/components/i18n-provider";

/** 009/US4: Gesperrte Teilnehmer mit "Freigeben" (nur Organisator). */
export function BlockedList({
  pollToken,
  blocks,
}: {
  pollToken: string;
  blocks: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const t = useMessages().blocked;

  async function unblock(blockId: string) {
    setBusy(blockId);
    try {
      await unblockAction(pollToken, { blockId });
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mt-4 border-t border-rule pt-3">
      <h4 className="text-sm font-bold text-ink">{t.heading}</h4>
      {blocks.length === 0 ? (
        <p className="mt-1 text-xs text-inkmute">
          {t.none}
        </p>
      ) : (
        <ul className="mt-2 space-y-1.5">
          {blocks.map((block) => (
            <li key={block.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="min-w-0 break-words text-ink">{block.name}</span>
              <button
                type="button"
                onClick={() => void unblock(block.id)}
                disabled={busy === block.id}
                className="text-xs font-medium text-accent-strong underline disabled:opacity-60"
              >
                {t.unblock}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
