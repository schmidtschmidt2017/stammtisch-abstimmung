import { FIXED_TEXTS } from "@/lib/ai-summary-prompts";
import {
  callN8nSummary,
  runAiSummaryPipeline,
  type AiKeyRecord,
  type N8nOutcome,
  type PipelineDeps,
} from "@/lib/ai-summary-fallback";
import type { KeyEffect, OpenAiResult } from "@/lib/openai-summary";
import type { SummaryRequest } from "@/lib/ai-summary";

const REQUEST: SummaryRequest = { poll: { title: "T", ended: false, totalVotes: 3 }, options: [] };
const KEY = "sk-proj-PipelineTestKeyAbCdEfGhIjKl0123";
const RECORD: AiKeyRecord = { keyVersion: 1, iv: "iv-current-gen00", authTag: "t".repeat(22), ciphertext: "c".repeat(40), checkStatus: "valid" };
const OPENAI_OK: OpenAiResult = { ok: true, summary: { category: "close_race", summary: "Knapp." }, keyEffect: "valid", requestIds: ["req_1"] };

function setup(overrides: Partial<PipelineDeps> = {}, n8n: N8nOutcome | null = { kind: "timeout", name: "TimeoutError", ms: 25000 }) {
  let clock = 1_000_000;
  const deps: PipelineDeps = {
    now: () => clock,
    callN8n: jest.fn(async () => {
      clock += 1000;
      return (n8n ?? { kind: "missing_env", ms: 0 }) as N8nOutcome;
    }),
    loadKey: jest.fn(async () => ({ pollId: "poll-1", record: RECORD })),
    masterKeys: jest.fn(() => ({ current: 1, keys: new Map([[1, Buffer.alloc(32)]]) })),
    decrypt: jest.fn(() => KEY),
    consumePollLimit: jest.fn(async () => "allowed" as const),
    runOpenAi: jest.fn(async () => OPENAI_OK),
    setKeyStatus: jest.fn(),
    reencrypt: jest.fn(),
    log: jest.fn(),
    configError: jest.fn(),
    ...overrides,
  };
  const run = (viewer = { isOrganizer: false, blocked: false }, deadline = clock + 50_000) =>
    runAiSummaryPipeline({ request: REQUEST, viewer, deadline }, deps);
  return { deps, run, advance: (ms: number) => (clock += ms) };
}

describe("runAiSummaryPipeline: n8n zuerst", () => {
  it("n8n ok: kein OpenAI, keine Zaehlung", async () => {
    const { deps, run } = setup({}, { kind: "ok", summary: { category: "clear_favorite", summary: "n8n" }, status: 200, ms: 8000 });
    await expect(run()).resolves.toEqual({ ok: true, summary: { category: "clear_favorite", summary: "n8n" } });
    expect(deps.runOpenAi).not.toHaveBeenCalled();
    expect(deps.consumePollLimit).not.toHaveBeenCalled();
    expect(deps.loadKey).not.toHaveBeenCalled();
  });

  it("n8n ok mit unknown: Text anzeigen, KEIN Fallback (FR-003)", async () => {
    const { deps, run } = setup({}, { kind: "ok", summary: { category: "unknown", summary: FIXED_TEXTS.unknown }, status: 200, ms: 5000 });
    await expect(run()).resolves.toEqual({ ok: true, summary: { category: "unknown", summary: FIXED_TEXTS.unknown } });
    expect(deps.runOpenAi).not.toHaveBeenCalled();
  });

  it.each<N8nOutcome>([
    { kind: "missing_env", ms: 0 },
    { kind: "network", name: "TypeError", ms: 50 },
    { kind: "timeout", name: "TimeoutError", ms: 25000 },
    { kind: "http", status: 502, ms: 300 },
    { kind: "unusable", status: 200, ms: 300 },
  ])("n8n %j: Fallback, Zaehlung genau einmal VOR OpenAI", async (outcome) => {
    const order: string[] = [];
    const { deps, run } = setup(
      {
        consumePollLimit: jest.fn(async () => (order.push("count"), "allowed" as const)),
        runOpenAi: jest.fn(async () => (order.push("openai"), OPENAI_OK)),
      },
      outcome,
    );
    await expect(run()).resolves.toEqual({ ok: true, summary: OPENAI_OK.ok ? OPENAI_OK.summary : null });
    expect(order).toEqual(["count", "openai"]);
    expect(deps.runOpenAi).toHaveBeenCalledWith(expect.objectContaining({ apiKey: KEY }));
  });

  it("n8n 401/403/404 wird als Konfigurationsfehler gemeldet", async () => {
    const { deps, run } = setup({}, { kind: "http", status: 403, ms: 100 });
    await run();
    expect(deps.configError).toHaveBeenCalledWith(expect.objectContaining({ source: "n8n", status: 403 }));
  });
});

describe("Fallback-Voraussetzungen: ohne Zaehlung, ohne OpenAI", () => {
  const cases: [string, Partial<PipelineDeps>, { isOrganizer: boolean; blocked: boolean }, string, string][] = [
    ["kein Key", { loadKey: jest.fn(async () => null) }, { isOrganizer: false, blocked: false }, "UNAVAILABLE", "no_key"],
    ["gesperrt", {}, { isOrganizer: false, blocked: true }, "UNAVAILABLE", "blocked"],
    ["invalid (Teilnehmer)", { loadKey: jest.fn(async () => ({ pollId: "poll-1", record: { ...RECORD, checkStatus: "invalid" as const } })) }, { isOrganizer: false, blocked: false }, "UNAVAILABLE", "invalid"],
    ["invalid (Organisator)", { loadKey: jest.fn(async () => ({ pollId: "poll-1", record: { ...RECORD, checkStatus: "invalid" as const } })) }, { isOrganizer: true, blocked: false }, "AI_KEY_INVALID", "invalid"],
    ["no_quota (Organisator)", { loadKey: jest.fn(async () => ({ pollId: "poll-1", record: { ...RECORD, checkStatus: "no_quota" as const } })) }, { isOrganizer: true, blocked: false }, "AI_KEY_NO_QUOTA", "no_quota"],
    ["model_missing (Organisator)", { loadKey: jest.fn(async () => ({ pollId: "poll-1", record: { ...RECORD, checkStatus: "model_missing" as const } })) }, { isOrganizer: true, blocked: false }, "AI_KEY_MODEL_MISSING", "model_missing"],
    ["Master-Key fehlt", { masterKeys: jest.fn(() => null) }, { isOrganizer: false, blocked: false }, "UNAVAILABLE", "master_missing"],
    ["Entschluesselung scheitert", { decrypt: jest.fn(() => null) }, { isOrganizer: false, blocked: false }, "UNAVAILABLE", "decrypt_failed"],
    ["entschluesselt, aber kein gueltiges Format", { decrypt: jest.fn(() => "kaputt") }, { isOrganizer: false, blocked: false }, "UNAVAILABLE", "decrypt_failed"],
  ];
  it.each(cases)("%s", async (_name, overrides, viewer, error, skipReason) => {
    const { deps, run } = setup(overrides);
    await expect(run(viewer)).resolves.toEqual({ ok: false, error });
    expect(deps.consumePollLimit).not.toHaveBeenCalled();
    expect(deps.runOpenAi).not.toHaveBeenCalled();
    expect(deps.log).toHaveBeenCalledWith(expect.objectContaining({ fallback: { attempted: false, skipReason } }));
  });

  it("zu wenig Restzeit nach n8n: kein Start, keine Zaehlung", async () => {
    const { deps, run } = setup({}, { kind: "timeout", name: "TimeoutError", ms: 25000 });
    await expect(run(undefined, 1_000_000 + 10_000)).resolves.toEqual({ ok: false, error: "UNAVAILABLE" });
    expect(deps.consumePollLimit).not.toHaveBeenCalled();
  });

  it("Tageslimit erreicht: POLL_LIMIT; Zaehlfehler: UNAVAILABLE - beides ohne OpenAI", async () => {
    const limited = setup({ consumePollLimit: jest.fn(async () => "limited" as const) });
    await expect(limited.run()).resolves.toEqual({ ok: false, error: "POLL_LIMIT" });
    expect(limited.deps.runOpenAi).not.toHaveBeenCalled();
    const broken = setup({ consumePollLimit: jest.fn(async () => "error" as const) });
    await expect(broken.run()).resolves.toEqual({ ok: false, error: "UNAVAILABLE" });
    expect(broken.deps.runOpenAi).not.toHaveBeenCalled();
  });
});

describe("Ergebnis des OpenAI-Durchlaufs", () => {
  const failed = (keyEffect: KeyEffect, organizerError?: "AI_KEY_INVALID" | "AI_KEY_NO_QUOTA" | "AI_KEY_MODEL_MISSING", config = false): OpenAiResult => ({
    ok: false,
    step: "classify",
    failure: { kind: "http", status: 401 },
    keyEffect,
    organizerError,
    config,
    requestIds: [],
  });

  it("401: Status invalid mit dem geladenen IV, Organisator bekommt den Hinweis", async () => {
    const { deps, run } = setup({ runOpenAi: jest.fn(async () => failed("invalid", "AI_KEY_INVALID")) });
    await expect(run({ isOrganizer: true, blocked: false })).resolves.toEqual({ ok: false, error: "AI_KEY_INVALID" });
    expect(deps.setKeyStatus).toHaveBeenCalledWith("poll-1", "invalid", RECORD.iv);
    const participant = setup({ runOpenAi: jest.fn(async () => failed("invalid", "AI_KEY_INVALID")) });
    await expect(participant.run()).resolves.toEqual({ ok: false, error: "UNAVAILABLE" });
  });

  it("unveraendert: kein Status-Update; Konfigurationsfehler werden gemeldet", async () => {
    const { deps, run } = setup({ runOpenAi: jest.fn(async () => failed("unchanged", undefined, true)) });
    await expect(run()).resolves.toEqual({ ok: false, error: "UNAVAILABLE" });
    expect(deps.setKeyStatus).not.toHaveBeenCalled();
    expect(deps.configError).toHaveBeenCalledWith(expect.objectContaining({ source: "openai" }));
  });

  it("Erfolg mit unchecked-Key: Status wird valid", async () => {
    const { deps, run } = setup({
      loadKey: jest.fn(async () => ({ pollId: "poll-1", record: { ...RECORD, checkStatus: "unchecked" as const } })),
    });
    await run();
    expect(deps.setKeyStatus).toHaveBeenCalledWith("poll-1", "valid", RECORD.iv);
    expect(deps.reencrypt).not.toHaveBeenCalled();
  });

  describe("nach Rotation des Master-Keys: Status und Neu-Verschluesselung in EINEM Schreibvorgang (Review)", () => {
    const rotated = {
      loadKey: jest.fn(async () => ({ pollId: "poll-1", record: { ...RECORD, keyVersion: 1 } })),
      masterKeys: jest.fn(() => ({ current: 2, keys: new Map([[1, Buffer.alloc(32)], [2, Buffer.alloc(32, 1)]]) })),
    };
    it("401: neu verschluesselt MIT Status invalid, kein getrenntes Status-Update", async () => {
      const { deps, run } = setup({ ...rotated, runOpenAi: jest.fn(async () => failed("invalid", "AI_KEY_INVALID")) });
      await run();
      expect(deps.reencrypt).toHaveBeenCalledWith("poll-1", KEY, RECORD.iv, "invalid");
      expect(deps.setKeyStatus).not.toHaveBeenCalled();
    });
    it("Erfolg ohne Statuswechsel: neu verschluesselt ohne Status", async () => {
      const { deps, run } = setup(rotated);
      await run();
      expect(deps.reencrypt).toHaveBeenCalledWith("poll-1", KEY, RECORD.iv, undefined);
      expect(deps.setKeyStatus).not.toHaveBeenCalled();
    });
    it("Tageslimit: trotzdem neu verschluesselt, aber kein OpenAI", async () => {
      const { deps, run } = setup({ ...rotated, consumePollLimit: jest.fn(async () => "limited" as const) });
      await run();
      expect(deps.reencrypt).toHaveBeenCalledWith("poll-1", KEY, RECORD.iv, undefined);
      expect(deps.runOpenAi).not.toHaveBeenCalled();
    });
  });

  it("Logzeile mit Dauer, Fehlername und Retry-After (Review)", async () => {
    const rateLimited: OpenAiResult = {
      ok: false,
      step: "summary",
      failure: { kind: "http", status: 429, code: "rate_limit_exceeded", retryAfter: "20" },
      keyEffect: "unchanged",
      config: false,
      requestIds: ["req_9"],
    };
    const { deps, run } = setup({ runOpenAi: jest.fn(async () => rateLimited) }, { kind: "network", name: "TypeError", ms: 40 });
    await run();
    const entry = jest.mocked(deps.log).mock.calls[0][0];
    expect(entry.n8n).toMatchObject({ kind: "network", name: "TypeError", ms: 40 });
    expect(entry.openai).toMatchObject({ step: "summary", status: 429, retryAfter: "20", requestIds: ["req_9"] });
    expect(typeof entry.openai?.ms).toBe("number");
  });

  it("genau eine Logzeile, ohne Key", async () => {
    const { deps, run } = setup();
    await run();
    expect(deps.log).toHaveBeenCalledTimes(1);
    const entry = jest.mocked(deps.log).mock.calls[0][0];
    expect(entry).toMatchObject({ provider: "openai", outcome: "ok", fallback: { attempted: true } });
    expect(JSON.stringify(entry)).not.toContain(KEY);
  });
});

describe("callN8nSummary", () => {
  const ok = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
  it.each<[string, () => Promise<Response>, N8nOutcome["kind"]]>([
    ["2xx gueltig", async () => ok({ category: "close_race", summary: "Text" }), "ok"],
    ["2xx unknown", async () => ok({ category: "weird", summary: "Text" }), "ok"],
    ["2xx leer", async () => ok({ category: "close_race", summary: " " }), "unusable"],
    ["2xx kein JSON", async () => new Response("<html>", { status: 200 }), "unusable"],
    ["502", async () => ok({}, 502), "http"],
    ["Netzwerk", async () => Promise.reject(Object.assign(new Error("x"), { name: "TypeError" })), "network"],
    ["Timeout", async () => Promise.reject(Object.assign(new Error("x"), { name: "TimeoutError" })), "timeout"],
  ])("%s", async (_name, impl, kind) => {
    const fetchImpl = jest.fn(impl);
    const outcome = await callN8nSummary({ url: "https://n8n.test/hook", secret: "s", body: REQUEST, timeoutMs: 1000, fetchImpl });
    expect(outcome.kind).toBe(kind);
  });

  it("ohne URL oder Secret: missing_env, kein Netzaufruf", async () => {
    const fetchImpl = jest.fn();
    await expect(callN8nSummary({ url: undefined, secret: "s", body: REQUEST, timeoutMs: 1000, fetchImpl })).resolves.toMatchObject({ kind: "missing_env" });
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
