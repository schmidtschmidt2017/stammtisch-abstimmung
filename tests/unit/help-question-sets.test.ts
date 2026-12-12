import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { PrivacyPolicyDe } from "@/components/legal/privacy-de";
import { buildHelpChunks } from "@/lib/help/chunking";
import { evaluateQuestion, validateQuestionSet } from "@/lib/help/question-sets";

/*
 * 015/US4+US5: Fragenlisten "Test it" und Golden Set
 * (contracts/question-set.schema.json, data-model.md 8). Ohne Netzwerk.
 */

const chunks = buildHelpChunks({
  handbookMarkdown: readFileSync(join(process.cwd(), "content/hilfe/produkthandbuch.md"), "utf8"),
  privacyHtml: renderToStaticMarkup(createElement(PrivacyPolicyDe)),
});
const load = (name: string) => JSON.parse(readFileSync(join(process.cwd(), "tests/hilfe", name), "utf8")) as unknown;

describe("validateQuestionSet (Schema + Zusatzregeln)", () => {
  const valid = {
    name: "Mini",
    questions: [
      { id: "a", question: "Wie lange?", expect: { chunkId: "datenschutz-8-speicherdauer", answerContains: ["6 Monate"] } },
      { id: "b", question: "Schuhgröße?", expect: { refusal: true } },
    ],
  };

  it("akzeptiert eine gueltige Liste", () => {
    expect(validateQuestionSet(valid, { chunks })).toEqual([]);
  });

  it.each([
    ["Zusatzfeld", { ...valid, extra: 1 }],
    ["id-Muster", { ...valid, questions: [{ ...valid.questions[0], id: "A_1" }] }],
    ["Frage zu kurz", { ...valid, questions: [{ ...valid.questions[0], question: "x" }] }],
    ["chunkId-Muster", { ...valid, questions: [{ ...valid.questions[0], expect: { chunkId: "readme-x", answerContains: ["a"] } }] }],
    ["answerContains leer", { ...valid, questions: [{ ...valid.questions[0], expect: { chunkId: "datenschutz-8-speicherdauer", answerContains: [] } }] }],
    ["refusal false", { ...valid, questions: [{ id: "c", question: "abc", expect: { refusal: false } }] }],
    ["doppelte id", { ...valid, questions: [valid.questions[0], { ...valid.questions[1], id: "a" }] }],
    ["unbekannte chunkId", { ...valid, questions: [{ ...valid.questions[0], expect: { chunkId: "handbuch-gibt-es-nicht", answerContains: ["a"] } }] }],
  ])("lehnt ab: %s", (_name, set) => {
    expect(validateQuestionSet(set, { chunks }).length).toBeGreaterThan(0);
  });

  it("prueft Anzahl und Ablehnungen je Liste", () => {
    expect(validateQuestionSet(valid, { chunks, count: 6, refusals: "exactly-1" })).toContainEqual(expect.stringContaining("6"));
  });
});

describe("tests/hilfe/test-it.json (FR-035)", () => {
  it("6 Fragen, genau 1 Ablehnung, alle chunkIds existieren", () => {
    expect(validateQuestionSet(load("test-it.json"), { chunks, count: 6, refusals: "exactly-1" })).toEqual([]);
  });
});

describe("tests/hilfe/golden-set.json (FR-036)", () => {
  it("10 Paare, mindestens 1 Ablehnung, beide Dokumente", () => {
    expect(validateQuestionSet(load("golden-set.json"), { chunks, count: 10, refusals: "at-least-1", bothDocs: true })).toEqual([]);
  });
});

describe("evaluateQuestion", () => {
  const answerQ = { id: "a", question: "Wie lange?", expect: { chunkId: "datenschutz-8-speicherdauer", answerContains: ["6 Monate", "sechs Monate"] } };
  const refusalQ = { id: "b", question: "Schuhgröße?", expect: { refusal: true as const } };
  const source = { doc: "datenschutz" as const, docTitle: "Datenschutzerklärung", heading: "8. Speicherdauer", link: "/datenschutz" };
  const hits = [{ id: "datenschutz-8-speicherdauer", similarity: 0.6 }];

  it("Antwortfrage: Quelle und Inhalt (ohne Gross-/Kleinschreibung)", () => {
    expect(evaluateQuestion(answerQ, { outcome: "answered", text: "Nach SECHS MONATEN.", sources: [source], hits }, chunks)).toEqual({
      passed: true,
      retrievalHit: true,
      sourceOk: true,
      contentOk: true,
    });
  });

  it("Antwortfrage: falsche Quelle, fehlender Inhalt oder Ablehnung faellt durch", () => {
    const other = { ...source, heading: "4. Cookies" };
    expect(evaluateQuestion(answerQ, { outcome: "answered", text: "6 Monate", sources: [other], hits: [] }, chunks)).toMatchObject({
      passed: false,
      sourceOk: false,
      retrievalHit: false,
    });
    expect(evaluateQuestion(answerQ, { outcome: "answered", text: "bald", sources: [source], hits }, chunks)).toMatchObject({ passed: false, contentOk: false });
    expect(evaluateQuestion(answerQ, { outcome: "refused", sources: [], hits }, chunks)).toMatchObject({ passed: false });
  });

  it("Ablehnungsfrage: nur abgelehnt ohne Quellen besteht", () => {
    expect(evaluateQuestion(refusalQ, { outcome: "refused", sources: [], hits: [] }, chunks)).toMatchObject({ passed: true });
    expect(evaluateQuestion(refusalQ, { outcome: "answered", text: "Größe 44", sources: [source], hits }, chunks)).toMatchObject({ passed: false });
  });
});
