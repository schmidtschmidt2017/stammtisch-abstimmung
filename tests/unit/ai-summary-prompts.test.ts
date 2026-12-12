import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  buildPollText,
  CLASSIFY_PROMPT,
  FIXED_TEXTS,
  limitForOpenAi,
  MAX_OPENAI_INPUT_CHARS,
  SUMMARY_LANGUAGE_NAMES,
  SUMMARY_PROMPTS,
  summaryLanguageName,
} from "@/lib/ai-summary-prompts";
import type { SummaryRequest } from "@/lib/ai-summary";

/*
 * 014/FR-005: Der OpenAI-Pfad nutzt wortgleich die Texte des n8n-Workflows
 * (specs/013-ki-zusammenfassung/n8n-workflow.json).
 */

type N8nNode = { name: string; parameters: Record<string, unknown> };
const workflow = JSON.parse(
  readFileSync(join(process.cwd(), "specs/013-ki-zusammenfassung/n8n-workflow.json"), "utf8"),
) as { nodes: N8nNode[] };
const node = (name: string) => {
  const found = workflow.nodes.find((n) => n.name === name);
  if (!found) throw new Error(`Knoten fehlt: ${name}`);
  return found;
};
const N8N_EXPRESSION = "{{ $('Abstimmung als Text').item.json.pollText }}";
const PLACEHOLDER = "<POLL_TEXT>";
/** 018: Sprache im n8n-Prompt als Ausdruck aus dem Code-Knoten. */
const N8N_LANGUAGE = "{{ $('Abstimmung als Text').item.json.language }}";
const LANGUAGE = "<LANGUAGE>";
/** n8n-Prompt ohne "="-Ausdrucksmarker, Datenausdruck durch Platzhalter ersetzt. */
const n8nPrompt = (name: string) => {
  const text = String(node(name).parameters.text);
  expect(text.startsWith("=")).toBe(true);
  expect(text).toContain(N8N_EXPRESSION);
  return text.slice(1).replace(N8N_EXPRESSION, PLACEHOLDER).replace(N8N_LANGUAGE, LANGUAGE);
};
const n8nFixed = (name: string) => {
  const assignments = (node(name).parameters.assignments as { assignments: { name: string; value: string }[] }).assignments;
  return assignments.find((a) => a.name === "summary")!.value;
};
/** Fuehrt den Code-Knoten "Abstimmung als Text" mit derselben Eingabe aus. */
function runN8nNode(request: unknown): { pollText: string; language: string } {
  const jsCode = String(node("Abstimmung als Text").parameters.jsCode);
  const run = new Function("$input", jsCode) as (input: unknown) => { json: { pollText: string; language: string } }[];
  return run({ first: () => ({ json: { body: request } }) })[0].json;
}
const runN8nCode = (request: SummaryRequest) => runN8nNode(request).pollText;

const arg = (text: string, author: string, agrees: number) => ({ text, author, agrees });
const sample: SummaryRequest = {
  poll: { title: "Wohin zum Stammtisch?", ended: false, totalVotes: 6 },
  options: [
    { text: "Pizzeria Roma", author: "Bea", votes: 5, contra: [arg("Zu teuer", "Max", 1)], pro: [arg("Vegan", "Bea", 4)] },
    { text: "Thai-Imbiss", author: "Lena", votes: 1, contra: [], pro: [] },
  ],
};

describe("Prompts sind wortgleich mit n8n", () => {
  it("Einordnung", () => {
    expect(CLASSIFY_PROMPT(PLACEHOLDER)).toBe(n8nPrompt("KI-Einordnung"));
  });
  it("drei Zusammenfassungen", () => {
    expect(SUMMARY_PROMPTS.clear_favorite(PLACEHOLDER, LANGUAGE)).toBe(n8nPrompt("Zusammenfassung: Favorit"));
    expect(SUMMARY_PROMPTS.close_race(PLACEHOLDER, LANGUAGE)).toBe(n8nPrompt("Zusammenfassung: Knapp"));
    expect(SUMMARY_PROMPTS.controversial(PLACEHOLDER, LANGUAGE)).toBe(n8nPrompt("Zusammenfassung: Umstritten"));
  });
  it("feste Texte", () => {
    expect(FIXED_TEXTS.low_participation).toBe(n8nFixed("Antwort: zu wenig Beteiligung"));
    expect(FIXED_TEXTS.unknown).toBe(n8nFixed("Antwort: unklar"));
  });
});

describe("buildPollText entspricht dem n8n-Code-Knoten", () => {
  it("Normalfall", () => {
    expect(buildPollText(sample)).toBe(runN8nCode(sample));
  });
  it("Grenzfaelle: 61 Optionen, 21 Argumente, zu lange Texte", () => {
    const long = "x".repeat(700);
    const many: SummaryRequest = {
      poll: { title: long, ended: true, totalVotes: 99 },
      options: Array.from({ length: 61 }, (_, i) => ({
        text: `${long}${i}`,
        author: long,
        votes: i,
        contra: Array.from({ length: 21 }, (_, j) => arg(`${long}c${j}`, long, j)),
        pro: Array.from({ length: 21 }, (_, j) => arg(`${long}p${j}`, "Bea", j)),
      })),
    };
    expect(buildPollText(many)).toBe(runN8nCode(many));
  });
});

describe("limitForOpenAi (014 Standard 12)", () => {
  it("laesst kurze Texte unveraendert", () => {
    expect(limitForOpenAi("kurz\nText")).toBe("kurz\nText");
  });
  it("kuerzt lange Texte an einer Zeilengrenze und haengt einen Hinweis an", () => {
    const line = "y".repeat(99);
    const text = Array.from({ length: 1000 }, () => line).join("\n");
    const limited = limitForOpenAi(text);
    expect(limited.length).toBeLessThanOrEqual(MAX_OPENAI_INPUT_CHARS);
    expect(limited.endsWith("[… gekürzt: weitere Vorschlaege und Argumente ausgelassen]")).toBe(true);
    expect(limited.split("\n").slice(0, -1).every((l) => l === line)).toBe(true);
  });
});

describe("018: Sprache der Zusammenfassung", () => {
  it("ohne Angabe schreibt die KI wie bisher auf Deutsch", () => {
    expect(SUMMARY_PROMPTS.clear_favorite(PLACEHOLDER)).toContain("Schreibe auf Deutsch,");
  });
  it("die gewaehlte Sprache steht im Prompt", () => {
    expect(SUMMARY_PROMPTS.close_race(PLACEHOLDER, summaryLanguageName("fr"))).toContain("Schreibe auf Franzoesisch,");
  });
  it("App und n8n-Code-Knoten uebersetzen die Kuerzel gleich, Unbekanntes = Deutsch", () => {
    for (const code of ["de", "en", "es", "fr", "it", undefined, "__proto__"]) {
      expect(runN8nNode({ ...sample, language: code }).language).toBe(summaryLanguageName(code));
    }
    expect(Object.keys(SUMMARY_LANGUAGE_NAMES)).toEqual(["de", "en", "es", "fr"]);
  });
});
