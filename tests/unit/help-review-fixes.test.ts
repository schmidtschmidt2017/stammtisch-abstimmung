import { readFileSync } from "node:fs";
import { join } from "node:path";

import { runHelpChain, type ChainDeps } from "@/lib/help/chain";
import { createHelpChainDeps } from "@/lib/help/chain-deps";
import { chunkDocument, contentHash, diffAgainstIndex } from "@/lib/help/chunking";
import { HELP_DOCUMENTS, htmlToSections, parseMarkdownSections } from "@/lib/help/documents";
import { runHelpQuestion, type FlowDeps } from "@/lib/help/flow";
import { HELP_MAX_QUESTION_LENGTH, validateHelpQuestion } from "@/lib/help/messages";
import { classifyHelpOpenAiError, HELP_EMBEDDING_MODEL } from "@/lib/help/openai";

/*
 * 015, Code-Review (T056): je Fund ein Test, der vor der Korrektur rot war.
 */

const hit = (id: string, similarity: number) => ({ id, doc: "handbuch" as const, docTitle: "Produkthandbuch", heading: id, chunkIndex: 0, content: "x", similarity });
const chainDeps = (overrides: Partial<ChainDeps> = {}): ChainDeps => ({
  now: () => 0,
  embed: async () => ({ ok: true, vectors: [[0.1]], requestIds: [] }),
  search: async () => [hit("a", 0.2)],
  answer: async () => ({ ok: true, text: null, refusal: false, requestIds: [] }),
  ...overrides,
});

describe("Fund 1: Zeilenumbrueche zaehlen einmal (CRLF aus dem Formular)", () => {
  it("eine Frage mit Windows-Zeilenumbruechen bis 500 Zeichen ist erlaubt", () => {
    const lines = Array.from({ length: 10 }, () => "a".repeat(48)).join("\r\n"); // 480 + 10*1 sichtbar, 9 CRLF
    const checked = validateHelpQuestion(lines);
    expect(checked.ok).toBe(true);
    expect(checked.ok && checked.question.includes("\r")).toBe(false);
    expect(validateHelpQuestion("a".repeat(HELP_MAX_QUESTION_LENGTH) + "\r\nb")).toEqual({ ok: false, error: "QUESTION_TOO_LONG" });
  });
});

describe("Fund 2: Ablehnung an der Schwelle prueft nur das Embedding-Modell", () => {
  it("setzt den Key-Status NICHT auf valid", async () => {
    const result = await runHelpChain({ question: "Schuhgroesse?", deadline: 20_000 }, chainDeps());
    expect(result).toMatchObject({ ok: true, outcome: "refused", reason: "threshold", keyEffect: "unchanged" });
  });
});

describe("Fund 3: Zugriffsproblem nur beim Embedding laesst den gemeinsamen Key in Ruhe", () => {
  it.each([
    [401, "insufficient_permissions"],
    [401, undefined],
    [403, "missing_scope"],
  ])("Embedding %s %s -> unveraendert, Hinweis fuer den Organisator", (status, code) => {
    expect(classifyHelpOpenAiError("embedding", status, { error: { code } })).toEqual({
      keyEffect: "unchanged",
      organizerError: "EMBEDDING_MODEL_MISSING",
      config: false,
    });
  });
  it("ein wirklich ungueltiger Key bleibt invalid", () => {
    expect(classifyHelpOpenAiError("embedding", 401, { error: { code: "invalid_api_key" } }).keyEffect).toBe("invalid");
    expect(classifyHelpOpenAiError("answer", 401, { error: {} }).keyEffect).toBe("invalid");
  });
});

describe("Fund 4: Zeitueberschreitung der Suche ist kein Konfigurationsfehler", () => {
  it("Timeout -> config false; anderer Fehler -> config true", async () => {
    const timeout = Object.assign(new Error("x"), { name: "TimeoutError" });
    const slow = await runHelpChain({ question: "q", deadline: 20_000 }, chainDeps({ search: async () => Promise.reject(timeout) }));
    expect(slow).toMatchObject({ ok: false, step: "search", config: false, keyEffect: "unchanged" });
    const broken = await runHelpChain({ question: "q", deadline: 20_000 }, chainDeps({ search: async () => Promise.reject(new Error("42883")) }));
    expect(broken).toMatchObject({ ok: false, step: "search", config: true });
  });
});

describe("Fund 5: verschobene Abschnitte werden neu geschrieben", () => {
  it("gleicher Inhalt an anderer Position gilt als geaendert", () => {
    const [handbuch] = HELP_DOCUMENTS;
    const before = chunkDocument(handbuch, [{ heading: "B", text: "Text B" }]);
    const after = chunkDocument(handbuch, [{ heading: "A", text: "Neu" }, { heading: "B", text: "Text B" }]);
    const state = before.map((c) => ({ id: c.id, content_hash: c.contentHash }));
    expect(diffAgainstIndex(after, state).changed.map((c) => c.id)).toEqual(["handbuch-b"]);
    expect(contentHash("Text")).toBe(contentHash("Text"));
  });
});

describe("Fund 6: Modellname in Code und Datenbank passen zusammen", () => {
  it("help_index_ready in Migration 0019 prueft genau HELP_EMBEDDING_MODEL", () => {
    const sql = readFileSync(join(process.cwd(), "supabase/migrations/0019_help_chunks.sql"), "utf8");
    const model = sql.match(/h\.embedding_model = '([^']+)'/)?.[1];
    expect(model).toBe(HELP_EMBEDDING_MODEL);
  });
});

describe("Fund 7: Konfigurationsfehler im Pruefbefehl enden mit Exit 2", () => {
  it("hilfe:pruefen baut den Datenbank-Client mit Exit-Code 2", () => {
    const source = readFileSync(join(process.cwd(), "scripts/hilfe-pruefen.ts"), "utf8");
    expect(source).toMatch(/createScriptDbClient\(\{[^}]*\}, 2\)/);
  });
});

describe("Fund 8 und 9: Datenschutz-HTML und Einleitung des Handbuchs", () => {
  it("ungueltige numerische Entitaet bleibt als Text stehen statt abzubrechen", () => {
    const sections = htmlToSections("<section><h2>Titel</h2><p>A &#99999999; B &#x48;</p></section>");
    expect(sections).toEqual([{ heading: "Titel", text: "A &#99999999; B H" }]);
  });
  it("Text vor dem ersten ## wird unter der Hauptueberschrift indexiert", () => {
    const sections = parseMarkdownSections("# Handbuch\n\nEinleitung hier.\n\n## Teil\n\nInhalt.");
    expect(sections).toEqual([
      { heading: "Handbuch", text: "Einleitung hier." },
      { heading: "Teil", text: "Inhalt." },
    ]);
  });
});

describe("Fund 10: eine gemeinsame Verdrahtung fuer App und Pruefbefehl", () => {
  it("createHelpChainDeps nutzt den uebergebenen Key und das Modell", async () => {
    const fetchImpl = jest.fn(async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body));
      return new Response(
        JSON.stringify(
          body.input && Array.isArray(body.input)
            ? { data: [{ index: 0, embedding: Array(1536).fill(0) }] }
            : { status: "completed", output: [{ type: "message", content: [{ type: "output_text", text: "{}" }] }] },
        ),
        { status: 200 },
      );
    });
    const deps = createHelpChainDeps({ apiKey: "sk-test-key", model: "m-1", search: async () => [], fetchImpl: fetchImpl as never });
    await deps.embed("Frage", 1000);
    await deps.answer("Frage", [hit("a", 0.9)], 1000);
    const [embedCall, answerCall] = fetchImpl.mock.calls;
    expect((embedCall[1].headers as Record<string, string>).Authorization).toBe("Bearer sk-test-key");
    expect(JSON.parse(String(answerCall[1].body)).model).toBe("m-1");
  });

  it("runHelpQuestion fragt Key und Index-Zustand gleichzeitig ab", async () => {
    const order: string[] = [];
    let releaseKey!: () => void;
    const deps = {
      now: () => 0,
      loadKey: () => new Promise((resolve) => { order.push("loadKey"); releaseKey = () => resolve(null); }),
      indexReady: async () => (order.push("indexReady"), true),
      log: () => {},
      configError: () => {},
    } as unknown as FlowDeps;
    const pending = runHelpQuestion({ question: "q", deadline: 20_000 }, deps);
    await Promise.resolve();
    // Beide laufen, bevor das Laden des Keys fertig ist.
    expect([...order].sort()).toEqual(["indexReady", "loadKey"]);
    releaseKey();
    await expect(pending).resolves.toEqual({ ok: false, error: "NO_KEY" });
  });
});
