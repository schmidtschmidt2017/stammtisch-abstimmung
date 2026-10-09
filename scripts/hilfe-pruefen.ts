import { readFileSync } from "node:fs";
import { join } from "node:path";

import { HELP_MIN_SIMILARITY, runHelpChain } from "@/lib/help/chain";
import { buildHelpAnswerBody, embedTexts, requestHelpAnswer } from "@/lib/help/openai";
import { evaluateQuestion, validateQuestionSet, type Question, type QuestionRun, type QuestionSet } from "@/lib/help/question-sets";
import { searchHelpChunksWith } from "@/lib/help/search";
import { openAiModel } from "@/lib/openai-core";

import { buildLocalChunks, createScriptDbClient, loadScriptEnv, requireEnv, ROOT } from "./help-script-env";

/*
 * 015/US4+US5: npm run hilfe:pruefen [-- --set test-it|golden] [--only <id>] [--repeat <n>]
 * Stellt die Fragen an dieselbe Kette wie die App, nur mit dem Betreiber-Key
 * (FR-018). Keine Zaehlung je Abstimmung. Exit 0 bestanden, 1 nicht, 2 Konfiguration.
 */

const DEADLINE_MS = 18_000;

function option(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? undefined : process.argv[index + 1];
}

async function main(): Promise<void> {
  loadScriptEnv();
  const setName = option("set") ?? "test-it";
  if (setName !== "test-it" && setName !== "golden") {
    console.error("--set muss test-it oder golden sein");
    process.exit(2);
  }
  const repeat = Number(option("repeat") ?? "1");
  if (!Number.isInteger(repeat) || repeat < 1 || repeat > 20) {
    console.error("--repeat muss zwischen 1 und 20 liegen");
    process.exit(2);
  }
  const only = option("only");

  const chunks = buildLocalChunks();
  const file = setName === "golden" ? "golden-set.json" : "test-it.json";
  const raw = JSON.parse(readFileSync(join(ROOT, "tests/hilfe", file), "utf8")) as unknown;
  const rules =
    setName === "golden"
      ? { chunks, count: 10, refusals: "at-least-1" as const, bothDocs: true }
      : { chunks, count: 6, refusals: "exactly-1" as const };
  const problems = validateQuestionSet(raw, rules);
  if (problems.length) {
    console.error(`Fragenliste ${file} ungültig:\n  ${problems.join("\n  ")}`);
    process.exit(2);
  }
  const set = raw as QuestionSet;
  const questions: Question[] = only ? set.questions.filter((q) => q.id === only) : set.questions;
  if (!questions.length) {
    console.error(`Keine Frage mit id ${only}`);
    process.exit(2);
  }

  const { HELP_OPENAI_API_KEY, APP_DB_KEY } = requireEnv(["HELP_OPENAI_API_KEY", "APP_DB_KEY"], 2);
  const db = createScriptDbClient({ "x-app-db-key": APP_DB_KEY });
  const model = openAiModel();
  console.log(`${set.name} · ${questions.length} Frage(n) × ${repeat} · Modell ${model} · Schwelle ${HELP_MIN_SIMILARITY}\n`);

  let passed = 0;
  let total = 0;
  let retrievalHits = 0;
  let answerQuestions = 0;
  let minExpected = Infinity;
  let maxRefusal = -Infinity;

  for (const question of questions) {
    for (let round = 1; round <= repeat; round++) {
      const result = await runHelpChain(
        { question: question.question, deadline: Date.now() + DEADLINE_MS },
        {
          now: Date.now,
          embed: (text, timeoutMs) => embedTexts(HELP_OPENAI_API_KEY, [text], timeoutMs),
          search: (vector, count, timeoutMs) => searchHelpChunksWith(db, vector, count, timeoutMs),
          answer: (q, hits, timeoutMs) => requestHelpAnswer(HELP_OPENAI_API_KEY, buildHelpAnswerBody(q, hits, model), timeoutMs),
        },
      );
      const run: QuestionRun = result.ok
        ? result.outcome === "answered"
          ? { outcome: "answered", text: result.text, sources: result.sources, hits: result.hits }
          : { outcome: "refused", sources: [], hits: result.hits }
        : { outcome: "error", sources: [], hits: result.hits };
      const verdict = evaluateQuestion(question, run, chunks);
      total += 1;
      if (verdict.passed) passed += 1;

      const isRefusal = "refusal" in question.expect;
      const expectedId = isRefusal ? undefined : (question.expect as { chunkId: string }).chunkId;
      if (!isRefusal) {
        answerQuestions += 1;
        if (verdict.retrievalHit) retrievalHits += 1;
        const score = run.hits.find((hit) => hit.id === expectedId)?.similarity;
        if (score !== undefined) minExpected = Math.min(minExpected, score);
      } else if (run.hits.length) {
        maxRefusal = Math.max(maxRefusal, run.hits[0].similarity);
      }

      console.log(`[${question.id}${repeat > 1 ? ` #${round}` : ""}] ${question.question}`);
      console.log(`  Treffer: ${run.hits.map((hit) => `${hit.id} ${hit.similarity.toFixed(2)}`).join(" · ") || "–"}`);
      if (run.outcome === "answered") {
        console.log(`  Antwort: ${run.text}`);
        console.log(`  Quellen: ${run.sources.map((s) => `${s.docTitle} · ${s.heading}`).join("; ")}`);
      } else if (run.outcome === "refused") {
        console.log(`  Abgelehnt (${result.ok && result.outcome === "refused" ? result.reason : ""})`);
      } else if (!result.ok) {
        const f = result.failure;
        console.log(`  Fehler: ${result.step} ${f.kind}${f.kind === "http" ? ` ${f.status} ${f.code ?? ""}` : ""}`);
      }
      const marks = isRefusal ? "" : ` (Quelle ${verdict.sourceOk ? "✓" : "✗"}, Inhalt ${verdict.contentOk ? "✓" : "✗"}, Suche ${verdict.retrievalHit ? "✓" : "✗"})`;
      console.log(`  ${verdict.passed ? "✅ bestanden" : "❌ nicht bestanden"}${marks}\n`);
    }
  }

  console.log(`Ergebnis: ${passed}/${total} bestanden · Suche ${retrievalHits}/${answerQuestions}`);
  console.log(
    `Kalibrierung: kleinste Ähnlichkeit erwarteter Treffer ${Number.isFinite(minExpected) ? minExpected.toFixed(3) : "–"} · ` +
      `größte Ähnlichkeit bei Ablehnungsfragen ${Number.isFinite(maxRefusal) ? maxRefusal.toFixed(3) : "–"}`,
  );

  // SC-001/002: Test it vollstaendig; SC-003: Golden Set Suche 10/10, Antworten >= 9/10.
  const ok =
    setName === "golden" && !only && repeat === 1
      ? retrievalHits === answerQuestions && passed >= Math.ceil(total * 0.9)
      : passed === total;
  process.exit(ok ? 0 : 1);
}

main().catch((error: unknown) => {
  console.error(`Abbruch: ${(error as Error)?.name ?? "Fehler"}`);
  process.exit(2);
});
