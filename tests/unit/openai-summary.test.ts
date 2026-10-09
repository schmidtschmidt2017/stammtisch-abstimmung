jest.mock("server-only", () => ({}));

import { CLASSIFY_PROMPT, FIXED_TEXTS, SUMMARY_PROMPTS } from "@/lib/ai-summary-prompts";
import {
  buildClassifyBody,
  buildSummaryBody,
  classifyOpenAiError,
  extractOutputText,
  OPENAI_RESPONSES_URL,
  runOpenAiSummary,
  validateOpenAiKey,
} from "@/lib/openai-summary";

const KEY = "sk-proj-TestKeyAbCdEfGhIjKlMnOpQrStUv0123";
const message = (text: string) => ({ status: "completed", output: [{ type: "reasoning" }, { type: "message", content: [{ type: "output_text", text }] }] });
const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

describe("Request-Bodies (014/FR-030)", () => {
  it("Einordnung: genau die erlaubten Felder, strenges Schema, store false", () => {
    const body = buildClassifyBody("TEXT", "gpt-test");
    expect(Object.keys(body).sort()).toEqual(["input", "max_output_tokens", "model", "reasoning", "store", "temperature", "text"]);
    expect(body).toMatchObject({ model: "gpt-test", store: false, reasoning: { effort: "none" }, temperature: 0, max_output_tokens: 300 });
    expect(body.input).toBe(CLASSIFY_PROMPT("TEXT"));
    expect(body.text.format).toMatchObject({ type: "json_schema", name: "poll_category", strict: true });
    expect(body.text.format.schema.additionalProperties).toBe(false);
  });

  it("Zusammenfassung: ohne text.format, Prompt der Kategorie", () => {
    const body = buildSummaryBody("close_race", "TEXT", "gpt-test");
    expect(Object.keys(body).sort()).toEqual(["input", "max_output_tokens", "model", "reasoning", "store", "temperature"]);
    expect(body).toMatchObject({ temperature: 0.4, max_output_tokens: 1200, store: false });
    expect(body.input).toBe(SUMMARY_PROMPTS.close_race("TEXT"));
  });
});

describe("extractOutputText", () => {
  it("ueberspringt reasoning und liest output_text", () => {
    expect(extractOutputText(message("Hallo"))).toEqual({ text: "Hallo", refusal: false, incomplete: false });
  });
  it("erkennt Refusal und incomplete", () => {
    expect(extractOutputText({ status: "completed", output: [{ type: "message", content: [{ type: "refusal", refusal: "nein" }] }] })).toEqual({ text: null, refusal: true, incomplete: false });
    expect(extractOutputText({ status: "incomplete", output: [] })).toEqual({ text: null, refusal: false, incomplete: true });
  });
  it("kein output-Array: null", () => {
    expect(extractOutputText({})).toBeNull();
    expect(extractOutputText(null)).toBeNull();
  });
});

describe("classifyOpenAiError (Fehlerzuordnung)", () => {
  it.each([
    [401, {}, "invalid", "AI_KEY_INVALID", false],
    [403, { code: "unsupported_country_region_territory" }, "unchanged", undefined, true],
    [403, { code: "other" }, "invalid", "AI_KEY_INVALID", false],
    [404, { code: "model_not_found" }, "model_missing", "AI_KEY_MODEL_MISSING", true],
    // 015/research.md 9: Projekt-Key ohne Modellzugriff liefert 403 model_not_found.
    [403, { code: "model_not_found" }, "model_missing", "AI_KEY_MODEL_MISSING", true],
    [429, { type: "insufficient_quota" }, "no_quota", "AI_KEY_NO_QUOTA", false],
    [429, { code: "credit_balance_exhausted" }, "no_quota", "AI_KEY_NO_QUOTA", false],
    [429, { code: "rate_limit_exceeded" }, "unchanged", undefined, false],
    [400, { code: "unsupported_parameter" }, "unchanged", undefined, true],
    [503, {}, "unchanged", undefined, false],
  ])("%s %j", (status, error, keyEffect, organizerError, config) => {
    expect(classifyOpenAiError(status as number, { error })).toEqual({ keyEffect, organizerError, config });
  });
});

describe("runOpenAiSummary", () => {
  const deadline = () => Date.now() + 50_000;

  it("Einordnung + Zusammenfassung, fetch-Optionen sicher", async () => {
    const fetchImpl = jest
      .fn()
      .mockResolvedValueOnce(json(200, message('{"category":"clear_favorite","reason":"klar"}'), { "x-request-id": "req_1" }))
      .mockResolvedValueOnce(json(200, message("  Die Pizzeria liegt vorn.  ")));
    const result = await runOpenAiSummary({ apiKey: KEY, pollText: "TEXT", model: "m", deadline: deadline(), fetchImpl });
    expect(result).toMatchObject({ ok: true, summary: { category: "clear_favorite", summary: "Die Pizzeria liegt vorn." }, keyEffect: "valid" });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe(OPENAI_RESPONSES_URL);
    expect(init).toMatchObject({ method: "POST", redirect: "error", cache: "no-store" });
    expect(init.headers.Authorization).toBe(`Bearer ${KEY}`);
    expect(JSON.stringify(init.body)).not.toMatch(/clientId|x-forwarded|user"|safety_identifier|metadata/);
  });

  it("low_participation: genau ein Aufruf, fester Text", async () => {
    const fetchImpl = jest.fn().mockResolvedValueOnce(json(200, message('{"category":"low_participation","reason":"x"}')));
    const result = await runOpenAiSummary({ apiKey: KEY, pollText: "T", model: "m", deadline: deadline(), fetchImpl });
    expect(result).toMatchObject({ ok: true, summary: { category: "low_participation", summary: FIXED_TEXTS.low_participation } });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("unbrauchbare Einordnung: unknown-Text, Key gilt als gueltig", async () => {
    const fetchImpl = jest.fn().mockResolvedValueOnce(json(200, message("kein json")));
    const result = await runOpenAiSummary({ apiKey: KEY, pollText: "T", model: "m", deadline: deadline(), fetchImpl });
    expect(result).toMatchObject({ ok: true, summary: { category: "unknown", summary: FIXED_TEXTS.unknown }, keyEffect: "valid" });
  });

  it("401 bei der Einordnung: Key invalid, Hinweis fuer den Organisator", async () => {
    const fetchImpl = jest.fn().mockResolvedValueOnce(json(401, { error: { message: "Incorrect API key sk-proj-T***0123" } }));
    const result = await runOpenAiSummary({ apiKey: KEY, pollText: "T", model: "m", deadline: deadline(), fetchImpl });
    expect(result).toMatchObject({ ok: false, step: "classify", keyEffect: "invalid", organizerError: "AI_KEY_INVALID" });
    expect(JSON.stringify(result)).not.toContain("Incorrect API key");
  });

  it("Netzwerkfehler und kaputter Body: unveraendert", async () => {
    const net = jest.fn().mockRejectedValueOnce(Object.assign(new Error("secret sk-proj-xyz"), { name: "TypeError" }));
    const a = await runOpenAiSummary({ apiKey: KEY, pollText: "T", model: "m", deadline: deadline(), fetchImpl: net });
    expect(a).toMatchObject({ ok: false, keyEffect: "unchanged", failure: { kind: "network", name: "TypeError" } });
    expect(JSON.stringify(a)).not.toContain("secret");
    const broken = jest.fn().mockResolvedValueOnce(new Response("<html>", { status: 200 }));
    const b = await runOpenAiSummary({ apiKey: KEY, pollText: "T", model: "m", deadline: deadline(), fetchImpl: broken });
    expect(b).toMatchObject({ ok: false, keyEffect: "unchanged", failure: { kind: "unusable" } });
  });

  it("Zusammenfassung incomplete oder Refusal: nicht verfuegbar", async () => {
    const fetchImpl = jest
      .fn()
      .mockResolvedValueOnce(json(200, message('{"category":"controversial","reason":"x"}')))
      .mockResolvedValueOnce(json(200, { status: "incomplete", output: [] }));
    const result = await runOpenAiSummary({ apiKey: KEY, pollText: "T", model: "m", deadline: deadline(), fetchImpl });
    expect(result).toMatchObject({ ok: false, step: "summary", keyEffect: "unchanged", failure: { kind: "incomplete" } });
  });

  it("zu wenig Restzeit vor der Zusammenfassung: kein zweiter Aufruf", async () => {
    const fetchImpl = jest.fn().mockResolvedValueOnce(json(200, message('{"category":"close_race","reason":"x"}')));
    const result = await runOpenAiSummary({ apiKey: KEY, pollText: "T", model: "m", deadline: Date.now() + 5_000, fetchImpl });
    expect(result).toMatchObject({ ok: false, step: "summary", failure: { kind: "deadline" } });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});

describe("validateOpenAiKey (GET /v1/models)", () => {
  it.each([
    [json(200, { data: [{ id: "m" }, { id: "x" }] }), "valid"],
    [json(200, { data: [{ id: "x" }] }), "model_missing"],
    [json(401, {}), "rejected"],
    [json(403, {}), "unchecked"],
    [json(429, {}), "unchecked"],
    [json(500, {}), "unchecked"],
  ])("%#", async (response, expected) => {
    const fetchImpl = jest.fn().mockResolvedValueOnce(response);
    await expect(validateOpenAiKey(KEY, "m", fetchImpl)).resolves.toBe(expected);
    expect(fetchImpl.mock.calls[0][1]).toMatchObject({ method: "GET", redirect: "error", cache: "no-store" });
  });
  it("Netzwerkfehler: unchecked", async () => {
    await expect(validateOpenAiKey(KEY, "m", jest.fn().mockRejectedValueOnce(new Error("x")))).resolves.toBe("unchecked");
  });
});
