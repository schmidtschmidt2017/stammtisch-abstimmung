import {
  buildEmbeddingBody,
  buildHelpAnswerBody,
  requestHelpAnswer,
  classifyHelpOpenAiError,
  embedTexts,
  HELP_EMBEDDING_DIMENSIONS,
  HELP_EMBEDDING_MODEL,
  OPENAI_EMBEDDINGS_URL,
} from "@/lib/help/openai";
import { buildHelpInput, HELP_ANSWER_SCHEMA, HELP_INSTRUCTIONS } from "@/lib/help/prompt";

/*
 * 015: OpenAI-Aufrufe der Hilfe (contracts/openai-requests.md).
 */

const KEY = "sk-proj-HelpTestKeyAbCdEfGhIjKlMnOp0123";
const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });
const vector = (seed: number) => Array.from({ length: HELP_EMBEDDING_DIMENSIONS }, (_, i) => (i === 0 ? seed : 0));

describe("Embeddings (US3)", () => {
  it("Body: genau model, input, encoding_format", () => {
    expect(buildEmbeddingBody(["a", "b"])).toEqual({ model: "text-embedding-3-small", input: ["a", "b"], encoding_format: "float" });
    expect(HELP_EMBEDDING_MODEL).toBe("text-embedding-3-small");
  });

  it("embedTexts: feste URL, sichere fetch-Optionen, Reihenfolge nach index", async () => {
    const fetchImpl = jest.fn().mockResolvedValue(
      json(200, { data: [{ index: 1, embedding: vector(2) }, { index: 0, embedding: vector(1) }] }, { "x-request-id": "req_e" }),
    );
    const result = await embedTexts(KEY, ["eins", "zwei"], 5000, fetchImpl);
    expect(result).toEqual({ ok: true, vectors: [vector(1), vector(2)], requestIds: ["req_e"] });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe(OPENAI_EMBEDDINGS_URL);
    expect(url).toBe("https://api.openai.com/v1/embeddings");
    expect(init).toMatchObject({ method: "POST", redirect: "error", cache: "no-store" });
    expect(init.headers.Authorization).toBe(`Bearer ${KEY}`);
    expect(JSON.parse(init.body)).toEqual(buildEmbeddingBody(["eins", "zwei"]));
  });

  it("falsche Vektor-Laenge oder fehlende Daten: unusable", async () => {
    const short = jest.fn().mockResolvedValue(json(200, { data: [{ index: 0, embedding: [0.1, 0.2] }] }));
    expect(await embedTexts(KEY, ["x"], 5000, short)).toMatchObject({ ok: false, failure: { kind: "unusable" }, keyEffect: "unchanged" });
    const missing = jest.fn().mockResolvedValue(json(200, { data: [] }));
    expect(await embedTexts(KEY, ["x"], 5000, missing)).toMatchObject({ ok: false, failure: { kind: "unusable" } });
  });

  it("HTTP-Fehler werden je Schritt zugeordnet, ohne Body nach aussen", async () => {
    const fetchImpl = jest.fn().mockResolvedValue(json(403, { error: { code: "model_not_found", message: "Project proj_x sk-…" } }));
    const result = await embedTexts(KEY, ["x"], 5000, fetchImpl);
    expect(result).toEqual({
      ok: false,
      failure: { kind: "http", status: 403, code: "model_not_found", type: undefined, retryAfter: undefined },
      keyEffect: "unchanged",
      organizerError: "EMBEDDING_MODEL_MISSING",
      config: false,
      requestIds: [],
    });
    expect(JSON.stringify(result)).not.toContain("sk-");
  });

  it("Netzwerkfehler: nur der Name", async () => {
    const fetchImpl = jest.fn().mockRejectedValue(Object.assign(new Error("boom with Bearer sk-x"), { name: "TypeError" }));
    expect(await embedTexts(KEY, ["x"], 5000, fetchImpl)).toMatchObject({ ok: false, failure: { kind: "network", name: "TypeError" } });
  });
});

describe("classifyHelpOpenAiError (contracts/openai-requests.md 3)", () => {
  it.each([
    // Seit dem Code-Review: fehlende Embedding-Rechte lassen den gemeinsamen Key in Ruhe,
    // nur ein wirklich ungueltiger Key (invalid_api_key) wird invalid.
    ["embedding", 401, {}, "unchanged", "EMBEDDING_MODEL_MISSING", false],
    ["embedding", 401, { code: "invalid_api_key" }, "invalid", "AI_KEY_INVALID", false],
    ["embedding", 429, { type: "insufficient_quota" }, "no_quota", "AI_KEY_NO_QUOTA", false],
    ["embedding", 403, { code: "model_not_found" }, "unchanged", "EMBEDDING_MODEL_MISSING", false],
    ["embedding", 404, { code: "model_not_found" }, "unchanged", "EMBEDDING_MODEL_MISSING", false],
    ["embedding", 403, { code: "other" }, "unchanged", "EMBEDDING_MODEL_MISSING", false],
    ["embedding", 403, { code: "unsupported_country_region_territory" }, "unchanged", undefined, true],
    ["embedding", 400, {}, "unchanged", undefined, true],
    ["embedding", 503, {}, "unchanged", undefined, false],
    ["answer", 403, { code: "model_not_found" }, "model_missing", "AI_KEY_MODEL_MISSING", true],
    ["answer", 404, { code: "model_not_found" }, "model_missing", "AI_KEY_MODEL_MISSING", true],
    ["answer", 429, { code: "rate_limit_exceeded" }, "unchanged", undefined, false],
  ])("%s %s %j", (step, status, error, keyEffect, organizerError, config) => {
    expect(classifyHelpOpenAiError(step as "embedding" | "answer", status as number, { error })).toEqual({ keyEffect, organizerError, config });
  });
});

describe("Antwort (US1)", () => {
  const hits = [
    { id: "datenschutz-8-speicherdauer", doc: "datenschutz" as const, docTitle: "Datenschutzerklärung", heading: "8. Speicherdauer", chunkIndex: 0, content: "Datenschutzerklärung – 8. Speicherdauer\n\n6 Monate.", similarity: 0.6 },
  ];
  const message = (text: string) => ({ status: "completed", output: [{ type: "reasoning" }, { type: "message", content: [{ type: "output_text", text }] }] });

  it("Body: genau die erlaubten Felder, strenges Schema, store false (FR-032)", () => {
    const body = buildHelpAnswerBody("Wie lange?", hits, "gpt-test");
    expect(Object.keys(body).sort()).toEqual(["input", "instructions", "max_output_tokens", "model", "reasoning", "store", "temperature", "text"]);
    expect(body).toMatchObject({ model: "gpt-test", store: false, reasoning: { effort: "none" }, temperature: 0, max_output_tokens: 500 });
    expect(body.instructions).toBe(HELP_INSTRUCTIONS);
    expect(body.input).toBe(buildHelpInput("Wie lange?", hits));
    expect(body.text.format).toEqual({ type: "json_schema", name: "help_answer", strict: true, schema: HELP_ANSWER_SCHEMA });
  });

  it("requestHelpAnswer: /v1/responses, Text aus output_text", async () => {
    const fetchImpl = jest.fn().mockResolvedValue(json(200, message('{"found":true}'), { "x-request-id": "req_a" }));
    const result = await requestHelpAnswer(KEY, buildHelpAnswerBody("q", hits, "m"), 5000, fetchImpl);
    expect(result).toEqual({ ok: true, text: '{"found":true}', refusal: false, requestIds: ["req_a"] });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe("https://api.openai.com/v1/responses");
    expect(init).toMatchObject({ redirect: "error", cache: "no-store" });
  });

  it("incomplete bzw. ohne output: Fehler ohne Key-Wirkung", async () => {
    const incomplete = jest.fn().mockResolvedValue(json(200, { status: "incomplete", output: [] }));
    expect(await requestHelpAnswer(KEY, {}, 5000, incomplete)).toMatchObject({ ok: false, failure: { kind: "incomplete" }, keyEffect: "unchanged" });
    const empty = jest.fn().mockResolvedValue(json(200, {}));
    expect(await requestHelpAnswer(KEY, {}, 5000, empty)).toMatchObject({ ok: false, failure: { kind: "unusable" } });
  });

  it("403 model_not_found im Antwort-Schritt: model_missing", async () => {
    const fetchImpl = jest.fn().mockResolvedValue(json(403, { error: { code: "model_not_found" } }));
    expect(await requestHelpAnswer(KEY, {}, 5000, fetchImpl)).toMatchObject({
      ok: false,
      keyEffect: "model_missing",
      organizerError: "AI_KEY_MODEL_MISSING",
      config: true,
    });
  });
});
