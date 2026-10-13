import type { MasterKeys } from "@/lib/ai-key-crypto";
import type { AiKeyRecord } from "@/lib/ai-summary-fallback";
import type { HelpChainResult } from "@/lib/help/chain";
import { runHelpQuestion, type FlowDeps } from "@/lib/help/flow";

/*
 * 015/US1: Ablauf einer Frage mit dem Key des Organisators
 * (contracts/help-action.md Schritte 5-11). Alles eingespritzt.
 */

const API_KEY = "sk-proj-FlowHelpKeyAbCdEfGhIjKlMnOp0123";
const QUESTION = "Wie lange werden Abstimmungen gespeichert? geheim-frage";
const ANSWER_TEXT = "Nach 6 Monaten. geheim-antwort";
const record = (checkStatus: AiKeyRecord["checkStatus"] = "valid", keyVersion = 1): AiKeyRecord => ({
  keyVersion,
  iv: "AAAAAAAAAAAAAAAA",
  authTag: "B".repeat(22),
  ciphertext: "C".repeat(40),
  checkStatus,
});
const master: MasterKeys = { current: 1, keys: new Map([[1, Buffer.alloc(32)]]) };
const answered: HelpChainResult = {
  ok: true,
  outcome: "answered",
  text: ANSWER_TEXT,
  sources: [{ doc: "datenschutz", docTitle: "Datenschutzerklärung", heading: "8. Speicherdauer", link: "/datenschutz" }],
  hits: [{ id: "datenschutz-8-speicherdauer", similarity: 0.62 }],
  keyEffect: "valid",
  requestIds: ["req_1"],
};

function setup(overrides: Partial<FlowDeps> = {}) {
  const order: string[] = [];
  const deps: FlowDeps = {
    now: () => 0,
    loadKey: jest.fn(async () => {
      order.push("loadKey");
      return { pollId: "poll-1", record: record() };
    }),
    masterKeys: jest.fn(() => master),
    decrypt: jest.fn(() => API_KEY),
    indexReady: jest.fn(async () => {
      order.push("indexReady");
      return true;
    }),
    consumePollLimit: jest.fn(async () => {
      order.push("count");
      return "allowed" as const;
    }),
    runChain: jest.fn(async () => {
      order.push("chain");
      return answered;
    }),
    setKeyStatus: jest.fn(),
    reencrypt: jest.fn(),
    log: jest.fn(),
    configError: jest.fn(),
    ...overrides,
  };
  return { deps, order };
}
const input = { question: QUESTION, deadline: 18_000 };

describe("runHelpQuestion", () => {
  it("Reihenfolge: Index und Key gleichzeitig, dann Zaehlung, Kette - Antwort mit Quellen", async () => {
    const { deps, order } = setup();
    expect(await runHelpQuestion(input, deps)).toEqual({ ok: true, answer: { kind: "answered", text: ANSWER_TEXT, sources: [{ doc: "datenschutz", docTitle: "Datenschutzerklärung", heading: "8. Speicherdauer", link: "/datenschutz" }] } });
    // Seit dem Code-Review starten Index-Abfrage und Key-Laden gleichzeitig (T056).
    expect(order).toEqual(["indexReady", "loadKey", "count", "chain"]);
    expect(deps.consumePollLimit).toHaveBeenCalledWith("poll-1");
    expect(deps.runChain).toHaveBeenCalledWith({ apiKey: API_KEY, question: QUESTION, deadline: 18_000 });
    expect(deps.setKeyStatus).not.toHaveBeenCalled();
  });

  it("abgelehnt (Kette): refused ohne Quellen", async () => {
    const { deps } = setup({
      runChain: async () => ({ ok: true, outcome: "refused", reason: "threshold", hits: [], keyEffect: "valid", requestIds: [] }),
    });
    expect(await runHelpQuestion(input, deps)).toEqual({ ok: true, answer: { kind: "refused" } });
  });

  it("kein Key: NO_KEY ohne Zaehlung und ohne OpenAI", async () => {
    const { deps } = setup({ loadKey: async () => null });
    expect(await runHelpQuestion(input, deps)).toEqual({ ok: false, error: "NO_KEY" });
    expect(deps.consumePollLimit).not.toHaveBeenCalled();
    expect(deps.runChain).not.toHaveBeenCalled();
  });

  it.each([
    ["invalid", "AI_KEY_INVALID"],
    ["no_quota", "AI_KEY_NO_QUOTA"],
    ["model_missing", "AI_KEY_MODEL_MISSING"],
  ] as const)("Status %s: %s ohne Aufruf", async (status, error) => {
    const { deps } = setup({ loadKey: async () => ({ pollId: "poll-1", record: record(status) }) });
    expect(await runHelpQuestion(input, deps)).toEqual({ ok: false, error });
    expect(deps.runChain).not.toHaveBeenCalled();
    expect(deps.consumePollLimit).not.toHaveBeenCalled();
  });

  it("Master-Key fehlt bzw. Entschluesselung scheitert: UNAVAILABLE + Konfigurationslog", async () => {
    const noMaster = setup({ masterKeys: () => null });
    expect(await runHelpQuestion(input, noMaster.deps)).toEqual({ ok: false, error: "UNAVAILABLE" });
    expect(noMaster.deps.configError).toHaveBeenCalled();
    const badDecrypt = setup({ decrypt: () => "kein-key" });
    expect(await runHelpQuestion(input, badDecrypt.deps)).toEqual({ ok: false, error: "UNAVAILABLE" });
    expect(badDecrypt.deps.runChain).not.toHaveBeenCalled();
  });

  it("Index leer bzw. nicht lesbar: UNAVAILABLE ohne Zaehlung", async () => {
    const { deps } = setup({ indexReady: async () => false });
    expect(await runHelpQuestion(input, deps)).toEqual({ ok: false, error: "UNAVAILABLE" });
    expect(deps.consumePollLimit).not.toHaveBeenCalled();
    expect(deps.configError).toHaveBeenCalled();
  });

  it("Zaehlung: limited -> POLL_LIMIT, error -> UNAVAILABLE, genau einmal", async () => {
    const limited = setup({ consumePollLimit: jest.fn(async () => "limited" as const) });
    expect(await runHelpQuestion(input, limited.deps)).toEqual({ ok: false, error: "POLL_LIMIT" });
    expect(limited.deps.runChain).not.toHaveBeenCalled();
    const failed = setup({ consumePollLimit: jest.fn(async () => "error" as const) });
    expect(await runHelpQuestion(input, failed.deps)).toEqual({ ok: false, error: "UNAVAILABLE" });
    const ok = setup();
    await runHelpQuestion(input, ok.deps);
    expect(ok.deps.consumePollLimit).toHaveBeenCalledTimes(1);
  });

  it("unchecked -> valid wird geschrieben; Fehler-Status nur bei Aenderung", async () => {
    const unchecked = setup({ loadKey: async () => ({ pollId: "poll-1", record: record("unchecked") }) });
    await runHelpQuestion(input, unchecked.deps);
    expect(unchecked.deps.setKeyStatus).toHaveBeenCalledWith("poll-1", "valid", "AAAAAAAAAAAAAAAA");

    const rejected = setup({
      runChain: async () => ({ ok: false, step: "embedding", failure: { kind: "http", status: 401 }, keyEffect: "invalid", organizerError: "AI_KEY_INVALID", config: false, hits: [], requestIds: [] }),
    });
    expect(await runHelpQuestion(input, rejected.deps)).toEqual({ ok: false, error: "AI_KEY_INVALID" });
    expect(rejected.deps.setKeyStatus).toHaveBeenCalledWith("poll-1", "invalid", "AAAAAAAAAAAAAAAA");
  });

  it("Embedding-Modell fehlt: eigener Hinweis, Status unveraendert", async () => {
    const { deps } = setup({
      runChain: async () => ({ ok: false, step: "embedding", failure: { kind: "http", status: 403, code: "model_not_found" }, keyEffect: "unchanged", organizerError: "EMBEDDING_MODEL_MISSING", config: false, hits: [], requestIds: [] }),
    });
    expect(await runHelpQuestion(input, deps)).toEqual({ ok: false, error: "EMBEDDING_MODEL_MISSING" });
    expect(deps.setKeyStatus).not.toHaveBeenCalled();
  });

  it("andere Fehler: UNAVAILABLE, Konfigurationsfehler werden gemeldet", async () => {
    const { deps } = setup({
      runChain: async () => ({ ok: false, step: "search", failure: { kind: "search_failed" }, keyEffect: "valid", config: true, hits: [], requestIds: [] }),
    });
    expect(await runHelpQuestion(input, deps)).toEqual({ ok: false, error: "UNAVAILABLE" });
    expect(deps.configError).toHaveBeenCalled();
  });

  it("nach einer Rotation: Neu-Verschluesselung mit Status, genau ein Schreibvorgang", async () => {
    const rotated: MasterKeys = { current: 2, keys: new Map([[1, Buffer.alloc(32)], [2, Buffer.alloc(32, 1)]]) };
    const { deps } = setup({ masterKeys: () => rotated, loadKey: async () => ({ pollId: "poll-1", record: record("unchecked", 1) }) });
    await runHelpQuestion(input, deps);
    expect(deps.reencrypt).toHaveBeenCalledWith("poll-1", API_KEY, "AAAAAAAAAAAAAAAA", "valid");
    expect(deps.setKeyStatus).not.toHaveBeenCalled();
  });

  it("genau eine Logzeile ohne Frage, Antwort und Key (FR-031)", async () => {
    const { deps } = setup();
    await runHelpQuestion(input, deps);
    expect(deps.log).toHaveBeenCalledTimes(1);
    const entry = (deps.log as jest.Mock).mock.calls[0][0];
    const text = JSON.stringify(entry);
    expect(text).not.toContain("geheim-frage");
    expect(text).not.toContain("geheim-antwort");
    expect(text).not.toContain(API_KEY);
    expect(entry).toMatchObject({ outcome: "answered", questionLength: QUESTION.length, hits: [{ id: "datenschutz-8-speicherdauer", similarity: 0.62 }] });
  });
});
