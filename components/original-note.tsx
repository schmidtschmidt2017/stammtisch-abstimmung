"use client";

import { useMessages } from "@/components/i18n-provider";

/**
 * 021: Unter einem uebersetzten Text - aufklappbar das Original. Ein
 * <details> ausserhalb des Stimm-Labels, damit ein Klick kein Haekchen setzt.
 */
export function OriginalNote({ original }: { original: string | null }) {
  const t = useMessages().common;
  if (!original) return null;
  return (
    <details className="mt-1 text-xs text-inkmute">
      <summary className="cursor-pointer select-none hover:text-ink">{t.showOriginal}</summary>
      <p lang="" className="mt-0.5 break-words italic">
        {original}
      </p>
    </details>
  );
}
