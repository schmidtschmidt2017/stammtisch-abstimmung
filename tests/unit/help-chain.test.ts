import { HELP_MIN_SIMILARITY, HELP_TOP_K, runHelpChain, type ChainDeps } from "@/lib/help/chain";
import type { HelpHit } from "@/lib/help/search";

/*
 * 015/US1+US2: deterministische Kette embed -> Top 4 -> Antwort
 * (research.md 6-7, data-model.md 7). Alle Abhaengigkeiten eingespritzt.
 */

const hit = (id: string, similarity: number, heading = id): HelpHit => ({
  id,
  doc: id.startsWith("handbuch") ? "handbuch" : "datenschutz",
  docTitle: id.startsWith("handbuch") ? "Produkthandbuch" : "Datenschutzerklärung",
  heading,
  chunkIndex: 0,
  content: `Titel – ${heading}\n\nText zu ${heading}`,
  similarity,
});

function setup(overrides: Partial<ChainDeps> = {}, now = 0) {
  const calls: string[] = [];
  let clock = now;
  const deps: ChainDeps = {
    now: () => clock,
    embed: jest.fn(async () => {
      calls.push("embed");
      return { ok: true as const, vectors: [[0.1]], requestIds: ["req_e"] };
    }),
    search: jest.fn(async () => {
      calls.push("search");
      return [hit("datenschutz-8-speicherdauer", 0.62, "8. Speicherdauer"), hit("handbuch-ueberblick", 0.41), hit("handbuch-wortfilter", 0.12)];
    }),
    answer: jest.fn(async () => {
      calls.push("answer");
      return { ok: true as const, text: JSON.stringify({ found: true, answer: "Nach 6 Monaten.", sources: [1] }), refusal: false, requestIds: ["req_a"] };
    }),
    ...overrides,
  };
  return { deps, calls, advance: (ms: number) => (clock += ms) };
}

describe("runHelpChain (US1)", () => {
  it("embed -> search(Top 4) -> answer, nur Treffer ueber der Schwelle im Prompt", async () => {
    const { deps, calls } = setup();
    const result = await runHelpChain({ question: "Wie lange?", deadline: 18_000 }, deps);
    expect(calls).toEqual(["embed", "search", "answer"]);
    expect(HELP_TOP_K).toBe(4);
    expect(deps.search).toHaveBeenCalledWith([0.1], 4, 4000);
    expect(deps.embed).toHaveBeenCalledWith("Wie lange?", 6000);
    const [question, hits, timeout] = (deps.answer as jest.Mock).mock.calls[0];
    expect(question).toBe("Wie lange?");
    expect(hits.map((h: HelpHit) => h.id)).toEqual(["datenschutz-8-speicherdauer", "handbuch-ueberblick"]);
    expect(hits.every((h: HelpHit) => h.similarity >= HELP_MIN_SIMILARITY)).toBe(true);
    expect(timeout).toBe(12_000);
    expect(result).toEqual({
      ok: true,
      outcome: "answered",
      text: "Nach 6 Monaten.",
      sources: [{ doc: "datenschutz", docTitle: "Datenschutzerklärung", heading: "8. Speicherdauer", link: "/datenschutz" }],
      hits: [
        { id: "datenschutz-8-speicherdauer", similarity: 0.62 },
        { id: "handbuch-ueberblick", similarity: 0.41 },
        { id: "handbuch-wortfilter", similarity: 0.12 },
      ],
      keyEffect: "valid",
      requestIds: ["req_e", "req_a"],
    });
  });

  it("Timeouts richten sich nach der Restzeit; unter 4 s keine Antwort", async () => {
    const { deps } = setup({}, 0);
    await runHelpChain({ question: "q", deadline: 3000 }, deps);
    expect(deps.embed).toHaveBeenCalledWith("q", 3000);
    expect(deps.answer).not.toHaveBeenCalled();
    const result = await runHelpChain({ question: "q", deadline: 3000 }, setup().deps);
    expect(result).toMatchObject({ ok: false, step: "answer", failure: { kind: "deadline" }, keyEffect: "valid" });
  });

  it("Fehler im Embedding-Schritt mit Key-Wirkung", async () => {
    const { deps } = setup({
      embed: async () => ({ ok: false as const, failure: { kind: "http" as const, status: 401 }, keyEffect: "invalid" as const, organizerError: "AI_KEY_INVALID" as const, config: false, requestIds: [] }),
    });
    expect(await runHelpChain({ question: "q", deadline: 18_000 }, deps)).toEqual({
      ok: false,
      step: "embedding",
      failure: { kind: "http", status: 401 },
      keyEffect: "invalid",
      organizerError: "AI_KEY_INVALID",
      config: false,
      hits: [],
      requestIds: [],
    });
    expect(deps.search).not.toHaveBeenCalled();
  });

  it("Suche wirft: step search, Konfigurationsfehler, Key-Status unveraendert", async () => {
    const { deps } = setup({ search: async () => Promise.reject(new Error("db")) });
    expect(await runHelpChain({ question: "q", deadline: 18_000 }, deps)).toMatchObject({
      ok: false,
      step: "search",
      failure: { kind: "search_failed" },
      keyEffect: "unchanged",
      config: true,
    });
  });

  it("Fehler im Antwort-Schritt reicht organizerError durch", async () => {
    const { deps } = setup({
      answer: async () => ({ ok: false as const, failure: { kind: "http" as const, status: 403, code: "model_not_found" }, keyEffect: "model_missing" as const, organizerError: "AI_KEY_MODEL_MISSING" as const, config: true, requestIds: ["req_x"] }),
    });
    expect(await runHelpChain({ question: "q", deadline: 18_000 }, deps)).toMatchObject({
      ok: false,
      step: "answer",
      keyEffect: "model_missing",
      organizerError: "AI_KEY_MODEL_MISSING",
      config: true,
      requestIds: ["req_e", "req_x"],
    });
  });
});

describe("runHelpChain: Ablehnung (US2)", () => {
  it("kein Treffer ueber der Schwelle: abgelehnt ohne Antwort-Aufruf (nur 1 Embedding)", async () => {
    const { deps } = setup({ search: async () => [hit("handbuch-wortfilter", 0.12), hit("datenschutz-1-verantwortlicher", 0.29)] });
    expect(await runHelpChain({ question: "Schuhgröße?", deadline: 18_000 }, deps)).toEqual({
      ok: true,
      outcome: "refused",
      reason: "threshold",
      hits: [
        { id: "handbuch-wortfilter", similarity: 0.12 },
        { id: "datenschutz-1-verantwortlicher", similarity: 0.29 },
      ],
      // Nur das Embedding-Modell wurde benutzt (Code-Review T056).
      keyEffect: "unchanged",
      requestIds: ["req_e"],
    });
    expect(deps.embed).toHaveBeenCalledTimes(1);
    expect(deps.answer).not.toHaveBeenCalled();
  });

  it("found false: abgelehnt (model)", async () => {
    const { deps } = setup({
      answer: async () => ({ ok: true as const, text: JSON.stringify({ found: false, answer: "", sources: [] }), refusal: false, requestIds: [] }),
    });
    expect(await runHelpChain({ question: "q", deadline: 18_000 }, deps)).toMatchObject({ ok: true, outcome: "refused", reason: "model", keyEffect: "valid" });
  });

  it("keine gueltige Quelle: abgelehnt (no_valid_source)", async () => {
    const { deps } = setup({
      answer: async () => ({ ok: true as const, text: JSON.stringify({ found: true, answer: "Erfunden.", sources: [7] }), refusal: false, requestIds: [] }),
    });
    expect(await runHelpChain({ question: "q", deadline: 18_000 }, deps)).toMatchObject({ ok: true, outcome: "refused", reason: "no_valid_source" });
  });
});
