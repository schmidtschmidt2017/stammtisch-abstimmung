import type { HelpChunk } from "@/lib/help/chunking";
import type { HelpSource } from "@/lib/help/messages";

/*
 * 015/US4+US5: Fragenlisten "Test it" und Golden Set pruefen und bewerten
 * (contracts/question-set.schema.json, data-model.md 8). Rein - genutzt vom
 * Unit-Test und vom Pruefbefehl scripts/hilfe-pruefen.ts. Das JSON-Schema
 * ist von Hand nachgebaut (keine neue Abhaengigkeit).
 */

export type QuestionExpect = { chunkId: string; answerContains: string[] } | { refusal: true };
export interface Question {
  id: string;
  question: string;
  expect: QuestionExpect;
}
export interface QuestionSet {
  name: string;
  description?: string;
  questions: Question[];
}

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const CHUNK_ID = /^(handbuch|datenschutz)-[a-z0-9]+(-[a-z0-9]+)*$/;
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const onlyKeys = (value: Record<string, unknown>, allowed: string[]) => Object.keys(value).every((key) => allowed.includes(key));
const text = (value: unknown, min: number, max: number) => typeof value === "string" && value.length >= min && value.length <= max;

/** Fehlerliste (leer = gueltig). Optional: Anzahl, Ablehnungen, beide Dokumente. */
export function validateQuestionSet(
  value: unknown,
  rules: { chunks: Pick<HelpChunk, "id">[]; count?: number; refusals?: "exactly-1" | "at-least-1"; bothDocs?: boolean },
): string[] {
  const errors: string[] = [];
  if (!isObject(value) || !onlyKeys(value, ["name", "description", "questions"])) return ["Liste: nur name, description, questions erlaubt"];
  if (!text(value.name, 1, 80)) errors.push("name: 1–80 Zeichen");
  if (value.description !== undefined && !text(value.description, 0, 500)) errors.push("description: höchstens 500 Zeichen");
  if (!Array.isArray(value.questions) || value.questions.length < 1 || value.questions.length > 20) {
    return [...errors, "questions: 1–20 Einträge"];
  }

  const known = new Set(rules.chunks.map((chunk) => chunk.id));
  const ids = new Set<string>();
  let refusals = 0;
  const docs = new Set<string>();
  value.questions.forEach((item: unknown, i: number) => {
    const at = `questions[${i}]`;
    if (!isObject(item) || !onlyKeys(item, ["id", "question", "expect"])) return void errors.push(`${at}: nur id, question, expect`);
    if (typeof item.id !== "string" || !ID.test(item.id) || item.id.length > 40) errors.push(`${at}.id: Muster ^[a-z0-9]+(-[a-z0-9]+)*$, ≤ 40`);
    else if (ids.has(item.id)) errors.push(`${at}.id: doppelt (${item.id})`);
    else ids.add(item.id);
    if (!text(item.question, 3, 500)) errors.push(`${at}.question: 3–500 Zeichen`);
    const expect = item.expect;
    if (isObject(expect) && onlyKeys(expect, ["refusal"]) && expect.refusal === true) {
      refusals += 1;
    } else if (
      isObject(expect) &&
      onlyKeys(expect, ["chunkId", "answerContains"]) &&
      typeof expect.chunkId === "string" &&
      CHUNK_ID.test(expect.chunkId) &&
      Array.isArray(expect.answerContains) &&
      expect.answerContains.length >= 1 &&
      expect.answerContains.every((entry) => text(entry, 1, 80))
    ) {
      if (!known.has(expect.chunkId)) errors.push(`${at}.expect.chunkId: unbekannt (${expect.chunkId})`);
      docs.add(expect.chunkId.split("-")[0]);
    } else {
      errors.push(`${at}.expect: { chunkId, answerContains[≥1] } oder { refusal: true }`);
    }
  });

  if (rules.count !== undefined && value.questions.length !== rules.count) errors.push(`Anzahl: genau ${rules.count} Fragen erwartet`);
  if (rules.refusals === "exactly-1" && refusals !== 1) errors.push("Ablehnungen: genau 1 erwartet");
  if (rules.refusals === "at-least-1" && refusals < 1) errors.push("Ablehnungen: mindestens 1 erwartet");
  if (rules.bothDocs && !(docs.has("handbuch") && docs.has("datenschutz"))) errors.push("Dokumente: beide müssen vorkommen");
  return errors;
}

export interface QuestionRun {
  outcome: "answered" | "refused" | "error";
  text?: string;
  sources: HelpSource[];
  hits: { id: string; similarity: number }[];
}

export interface QuestionVerdict {
  passed: boolean;
  /** Golden Set (SC-003): erwartete Quelle unter den gefundenen Abschnitten. */
  retrievalHit: boolean;
  sourceOk: boolean;
  contentOk: boolean;
}

export function evaluateQuestion(question: Question, run: QuestionRun, chunks: Pick<HelpChunk, "id" | "doc" | "heading">[]): QuestionVerdict {
  if ("refusal" in question.expect) {
    const passed = run.outcome === "refused" && run.sources.length === 0;
    return { passed, retrievalHit: true, sourceOk: passed, contentOk: passed };
  }
  const { chunkId, answerContains } = question.expect;
  const expected = chunks.find((chunk) => chunk.id === chunkId);
  const retrievalHit = run.hits.some((hit) => hit.id === chunkId);
  const sourceOk =
    run.outcome === "answered" && Boolean(expected) && run.sources.some((s) => s.doc === expected!.doc && s.heading === expected!.heading);
  const answer = (run.text ?? "").toLowerCase();
  const contentOk = run.outcome === "answered" && answerContains.some((part) => answer.includes(part.toLowerCase()));
  return { passed: sourceOk && contentOk, retrievalHit, sourceOk, contentOk };
}
