import { getRequestMessages } from "@/lib/i18n/server";
import { rankOptions } from "@/lib/summary";

/**
 * 009/US1: Zusammenfassung nach dem Ende fuer alle - alle Vorschlaege in
 * Rangfolge mit Stimmen, bewusst ohne "Gewinner" (FR-001).
 */
export async function PollResultSummary({ options }: { options: { text: string; voteCount: number }[] }) {
  const t = await getRequestMessages();
  const ranked = rankOptions(options);
  return (
    <section aria-labelledby="result-heading" className="mt-3 rounded-md bg-paper p-3 ring-1 ring-rule">
      <h2 id="result-heading" className="text-sm font-bold text-ink">
        {t.poll.result}
      </h2>
      {ranked.length ? (
        <ol className="mt-1 space-y-0.5 text-sm text-ink">
          {ranked.map((option, index) => (
            <li key={index} className="break-words">
              <span className="font-semibold tabular-nums">{option.rank}.</span> {option.text} –{" "}
              <span className="text-inkmute">{t.common.votes(option.voteCount)}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-1 text-sm text-inkmute">{t.common.noOptions}</p>
      )}
    </section>
  );
}
