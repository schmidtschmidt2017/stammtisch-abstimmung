import type { CensorWords } from "@/lib/censor-words";

/**
 * 008/US4: Jeder mit dem Link kann die geltende Liste aufklappen (FR-005).
 */
export function CensorWordsList({ words }: { words: CensorWords }) {
  return (
    <details className="mt-6 text-xs text-inkmute">
      <summary className="cursor-pointer font-medium text-ink hover:text-accent-strong">
        Gefilterte Wörter anzeigen
      </summary>
      <p className="mt-2">
        Diese Wörter werden auf dieser Seite nur mit Sternchen angezeigt – auch in
        Wortteilen, egal ob groß oder klein geschrieben.
      </p>
      <p className="mt-2 font-semibold text-ink">Für alle Abstimmungen</p>
      <p className="mt-1 break-words">
        {words.global.length ? words.global.map((entry) => entry.word).join(", ") : "–"}
      </p>
      <p className="mt-2 font-semibold text-ink">Zusätzlich in dieser Abstimmung</p>
      <p className="mt-1 break-words">
        {words.poll.length ? words.poll.map((entry) => entry.word).join(", ") : "–"}
      </p>
    </details>
  );
}
