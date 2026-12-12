"use client";

import { useMessages } from "@/components/i18n-provider";
import type { CensorWords } from "@/lib/censor-words";

/**
 * 008/US4: Geltende Liste aufklappen - nur im Organisator-Bereich, direkt
 * unter dem Wort-Editor (FR-005, geaendert 2026-09-29).
 */
export function CensorWordsList({ words }: { words: CensorWords }) {
  const t = useMessages().words;
  return (
    <details className="mt-2 text-xs text-inkmute">
      <summary className="cursor-pointer text-inkmute underline decoration-dotted underline-offset-2 hover:text-ink">
        {t.show}
      </summary>
      <p className="mt-2">
        {t.explain}
      </p>
      <p className="mt-2 font-semibold">{t.global}</p>
      <p className="mt-1 break-words">
        {words.global.length ? words.global.map((entry) => entry.word).join(", ") : "–"}
      </p>
      <p className="mt-2 font-semibold">{t.poll}</p>
      <p className="mt-1 break-words">
        {words.poll.length ? words.poll.map((entry) => entry.word).join(", ") : "–"}
      </p>
    </details>
  );
}
