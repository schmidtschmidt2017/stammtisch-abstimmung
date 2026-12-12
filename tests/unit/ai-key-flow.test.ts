import {
  formatAiKeyStatusLine,
  saveAiKeyFlow,
  testAiKeyFlow,
  type SaveDeps,
  type TestDeps,
} from "@/lib/ai-key-flow";
import type { AiKeyRecord } from "@/lib/ai-summary-fallback";
import { getMessages } from "@/lib/i18n/messages";

const de = getMessages("de");

const KEY = "sk-proj-FlowTestKeyAbCdEfGhIjKlMnOp0123";
const master = { current: 1, keys: new Map([[1, Buffer.alloc(32)]]) };
const encrypted = { keyVersion: 1, iv: "i".repeat(16), authTag: "t".repeat(22), ciphertext: "c".repeat(40) };

function saveDeps(overrides: Partial<SaveDeps> = {}): SaveDeps {
  return {
    masterKeys: jest.fn(() => master),
    consumeCheck: jest.fn(async () => "allowed" as const),
    validate: jest.fn(async () => "valid" as const),
    encrypt: jest.fn(() => encrypted),
    upsert: jest.fn(async () => true),
    ...overrides,
  };
}

describe("saveAiKeyFlow", () => {
  it("ohne Einverstaendnis: nichts tun", async () => {
    const deps = saveDeps();
    await expect(saveAiKeyFlow({ rawKey: KEY, consent: false }, deps)).resolves.toEqual({ error: "CONSENT_MISSING" });
    expect(deps.validate).not.toHaveBeenCalled();
  });

  it.each([
    ["sk-admin-" + "a".repeat(40), "KEY_ADMIN"],
    ["kein-key", "KEY_FORMAT"],
    ["sk-mit leerzeichen" + "a".repeat(30), "KEY_FORMAT"],
  ])("Format %s -> %s, ohne OpenAI-Aufruf", async (raw, error) => {
    const deps = saveDeps();
    await expect(saveAiKeyFlow({ rawKey: raw, consent: true }, deps)).resolves.toEqual({ error });
    expect(deps.consumeCheck).not.toHaveBeenCalled();
  });

  it("ohne Master-Key: STORAGE_UNAVAILABLE, keine Pruefung", async () => {
    const deps = saveDeps({ masterKeys: jest.fn(() => null) });
    await expect(saveAiKeyFlow({ rawKey: KEY, consent: true }, deps)).resolves.toEqual({ error: "STORAGE_UNAVAILABLE" });
    expect(deps.consumeCheck).not.toHaveBeenCalled();
  });

  it("Pruef-Bremse: limited/error ohne OpenAI-Aufruf", async () => {
    const limited = saveDeps({ consumeCheck: jest.fn(async () => "limited" as const) });
    await expect(saveAiKeyFlow({ rawKey: KEY, consent: true }, limited)).resolves.toEqual({ error: "CHECK_LIMITED" });
    expect(limited.validate).not.toHaveBeenCalled();
    const broken = saveDeps({ consumeCheck: jest.fn(async () => "error" as const) });
    await expect(saveAiKeyFlow({ rawKey: KEY, consent: true }, broken)).resolves.toEqual({ error: "UNKNOWN" });
  });

  it.each([
    ["valid", "valid", "SAVED_VALID"],
    ["model_missing", "model_missing", "SAVED_MODEL_MISSING"],
    ["unchecked", "unchecked", "SAVED_UNCHECKED"],
  ] as const)("Pruefung %s: speichern als %s", async (result, status, notice) => {
    const deps = saveDeps({ validate: jest.fn(async () => result) });
    await expect(saveAiKeyFlow({ rawKey: `  ${KEY}  `, consent: true }, deps)).resolves.toEqual({ ok: true, notice });
    expect(deps.encrypt).toHaveBeenCalledWith(KEY, master);
    expect(deps.upsert).toHaveBeenCalledWith(encrypted, "0123", status);
  });

  it("401: NICHT speichern, Antwort ohne Key", async () => {
    const deps = saveDeps({ validate: jest.fn(async () => "rejected" as const) });
    const result = await saveAiKeyFlow({ rawKey: KEY, consent: true }, deps);
    expect(result).toEqual({ error: "KEY_REJECTED" });
    expect(deps.upsert).not.toHaveBeenCalled();
    expect(JSON.stringify(result)).not.toContain(KEY);
  });
});

describe("testAiKeyFlow", () => {
  const record: AiKeyRecord = { ...encrypted, checkStatus: "no_quota" };
  const deps = (overrides: Partial<TestDeps> = {}): TestDeps => ({
    loadRecord: jest.fn(async () => record),
    masterKeys: jest.fn(() => master),
    decrypt: jest.fn(() => KEY),
    consumeCheck: jest.fn(async () => "allowed" as const),
    validate: jest.fn(async () => "valid" as const),
    setStatus: jest.fn(async () => {}),
    ...overrides,
  });

  it.each([
    ["valid", "valid", { ok: true, notice: "TEST_VALID" }],
    ["model_missing", "model_missing", { ok: true, notice: "TEST_MODEL_MISSING" }],
    ["rejected", "invalid", { error: "KEY_REJECTED" }],
  ] as const)("Pruefung %s: Status %s", async (result, status, expected) => {
    const d = deps({ validate: jest.fn(async () => result) });
    await expect(testAiKeyFlow(d)).resolves.toEqual(expected);
    expect(d.setStatus).toHaveBeenCalledWith(status, record.iv);
  });

  it("nicht erreichbar: Status unveraendert", async () => {
    const d = deps({ validate: jest.fn(async () => "unchecked" as const) });
    await expect(testAiKeyFlow(d)).resolves.toEqual({ ok: true, notice: "TEST_UNCHECKED" });
    expect(d.setStatus).not.toHaveBeenCalled();
  });

  it("Entschluesselung scheitert oder kein Key: ohne OpenAI-Aufruf", async () => {
    const broken = deps({ decrypt: jest.fn(() => null) });
    await expect(testAiKeyFlow(broken)).resolves.toEqual({ error: "STORAGE_UNAVAILABLE" });
    expect(broken.validate).not.toHaveBeenCalled();
    const none = deps({ loadRecord: jest.fn(async () => null) });
    await expect(testAiKeyFlow(none)).resolves.toEqual({ error: "NO_KEY" });
  });
});

describe("formatAiKeyStatusLine", () => {
  const base = { hint: "AbCd", checkedAt: "2026-10-05T08:00:00Z", updatedAt: "2026-10-04T22:30:00Z", usable: true };
  it("geprueft: mit Pruefdatum in Berliner Zeit", () => {
    expect(formatAiKeyStatusLine({ ...base, status: "valid" })).toBe("Hinterlegt: sk-…AbCd · funktioniert · geprüft am 05.10.2026");
  });
  it("ungeprueft: mit Speicherdatum (22:30 UTC = naechster Tag in Berlin)", () => {
    expect(formatAiKeyStatusLine({ ...base, status: "unchecked" })).toBe("Hinterlegt: sk-…AbCd · noch nicht geprüft · gespeichert am 05.10.2026");
  });
  it("nicht nutzbare Key-Version", () => {
    expect(formatAiKeyStatusLine({ ...base, status: "valid", usable: false })).toBe(
      "Hinterlegt: sk-…AbCd · Schlüssel kann gerade nicht genutzt werden – bitte neu eingeben",
    );
  });
  it("jede Meldung hat einen Text", () => {
    for (const text of Object.values(de.aiKey.messages)) expect(text.length).toBeGreaterThan(10);
  });
});

describe("Notfall-Hinweis nach Leck des Master-Keys (014, Review)", () => {
  it("sagt, dass der Schluessel entfernt wurde und bei OpenAI widerrufen werden soll", () => {
    expect(de.aiKey.revoked).toBe(
      "Dein Schlüssel wurde aus Sicherheitsgründen entfernt. Bitte widerrufe ihn in deinem OpenAI-Konto.",
    );
  });
});
