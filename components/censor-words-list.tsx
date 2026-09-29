import type { CensorWords } from "@/lib/censor-words";

/**
 * 008/US4: Geltende Liste aufklappen - nur im Organisator-Bereich, direkt
 * unter dem Wort-Editor (FR-005, geaendert 2026-09-29).
 */
export function CensorWordsList({ words }: { words: CensorWords }) {
  return (
    <details className="mt-2 text-xs text-inkmute">
      <summary className="cursor-pointer text-inkmute underline decoration-dotted underline-offset-2 hover:text-ink">
        Gefilterte Wörter anzeigen
      </summary>
      <p className="mt-2">
        Diese Wörter werden auf dieser Seite nur mit Sternchen angezeigt – auch in
        Wortteilen, egal ob groß oder klein geschrieben.
      </p>
      <p className="mt-2 font-semibold">Für alle Abstimmungen</p>
      <p className="mt-1 break-words">
        {words.global.length ? words.global.map((entry) => entry.word).join(", ") : "–"}
      </p>
      <p className="mt-2 font-semibold">Zusätzlich in dieser Abstimmung</p>
      <p className="mt-1 break-words">
        {words.poll.length ? words.poll.map((entry) => entry.word).join(", ") : "–"}
      </p>
    </details>
  );
}
