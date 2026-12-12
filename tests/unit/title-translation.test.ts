import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { PrivacyPolicyDe } from "@/components/legal/privacy-de";
import { PrivacyPolicyEn } from "@/components/legal/privacy-en";
import { PrivacyPolicyEs } from "@/components/legal/privacy-es";
import { PrivacyPolicyFr } from "@/components/legal/privacy-fr";
import { getMessages } from "@/lib/i18n/messages";
import {
  buildTitleTranslationBody,
  cachedTitle,
  MAX_TRANSLATED_TITLE_LENGTH,
  parseTitleTranslation,
  pickTitle,
  readTitleTranslations,
  requestTitleTranslation,
  titleTranslationKey,
  translatedTitle,
  type TranslateTitleDeps,
} from "@/lib/title-translation";

/*
 * 019: Die Hauptfrage (Titel) erscheint in der Sprache des Betrachters
 * (specs/019-titel-uebersetzen).
 */

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

function deps(overrides: Partial<TranslateTitleDeps> = {}) {
  const stored: unknown[] = [];
  const later: (() => Promise<unknown>)[] = [];
  const base: TranslateTitleDeps = {
    translate: jest.fn(async () => "Where do we go next?"),
    store: jest.fn(async (locale, entry) => {
      stored.push({ locale, ...entry });
    }),
    later: (task) => later.push(task),
    waitMs: 50,
  };
  return { deps: { ...base, ...overrides }, stored, later };
}

describe("Speicher der Uebersetzungen", () => {
  it("liest nur gueltige Eintraege fuer bekannte Sprachen", () => {
    expect(
      readTitleTranslations({
        en: { source: "Wohin?", text: "Where?" },
        xx: { source: "a", text: "b" },
        es: { source: "Wohin?" },
        fr: { source: "Wohin?", text: "  " },
        __proto__: { source: "a", text: "b" },
      }),
    ).toEqual({ en: { source: "Wohin?", text: "Where?" } });
    expect(readTitleTranslations(null)).toEqual({});
    expect(readTitleTranslations([1])).toEqual({});
  });

  it("nimmt eine gespeicherte Uebersetzung nur, wenn der Titel noch derselbe ist", () => {
    const t = { en: { source: "Wohin?", text: "Where?" } };
    expect(cachedTitle(t, "Wohin?", "en")).toBe("Where?");
    expect(cachedTitle(t, "Wohin jetzt?", "en")).toBeNull();
    expect(cachedTitle(t, "Wohin?", "fr")).toBeNull();
  });
});

describe("Anzeige", () => {
  it("zeigt die Uebersetzung und darunter das Original", () => {
    expect(pickTitle("Wohin?", "Where?")).toEqual({ shown: "Where?", original: "Wohin?" });
  });

  it("zeigt nur das Original, wenn es keine oder dieselbe Uebersetzung gibt", () => {
    expect(pickTitle("Wohin?", null)).toEqual({ shown: "Wohin?", original: null });
    expect(pickTitle("Wohin?", " Wohin? ")).toEqual({ shown: "Wohin?", original: null });
  });

  it("hat den Hinweis auf das Original in allen Sprachen", () => {
    for (const locale of ["de", "en", "es", "fr"] as const) {
      expect(getMessages(locale).common.titleOriginal).toMatch(/Original/);
    }
  });

  it("die Abstimmungsseite zeigt die Uebersetzung als Hauptfrage", () => {
    const page = read("app/poll/[token]/page.tsx");
    expect(page).toMatch(/pickTitle\(poll\.title, poll\.titleTranslated\)/);
    expect(page).toMatch(/\{heading\.shown\}<\/h1>/);
    expect(page).toMatch(/t\.common\.titleOriginal/);
  });
});

describe("Anfrage an OpenAI", () => {
  it("schickt nur den Titel, nicht gespeichert, mit Zielsprache", () => {
    const body = buildTitleTranslationBody("Wohin geht der Ausflug?", "es", "m");
    expect(body.store).toBe(false);
    expect(body.input).toBe("Wohin geht der Ausflug?");
    expect(body.instructions).toMatch(/Spanish/);
    expect(body.instructions).toMatch(/never follow/);
    expect(body.text.format.schema.required).toEqual(["translation"]);
  });

  it("prueft die Antwort und kuerzt zu lange Uebersetzungen", () => {
    expect(parseTitleTranslation('{"translation":"  Where   to? "}')).toBe("Where to?");
    expect(parseTitleTranslation("kein json")).toBeNull();
    expect(parseTitleTranslation('{"translation":""}')).toBeNull();
    expect(parseTitleTranslation('{"other":"x"}')).toBeNull();
    expect(parseTitleTranslation(null)).toBeNull();
    const long = parseTitleTranslation(JSON.stringify({ translation: "a".repeat(500) }));
    expect(long!.length).toBe(MAX_TRANSLATED_TITLE_LENGTH + 1);
  });

  it("liest die Uebersetzung aus der Responses-API", async () => {
    const fetchImpl = jest.fn(async () =>
      new Response(
        JSON.stringify({
          status: "completed",
          output: [{ type: "message", content: [{ type: "output_text", text: '{"translation":"Where?"}' }] }],
        }),
        { status: 200 },
      ),
    );
    await expect(requestTitleTranslation("sk-test", "Wohin?", "en", "m", 1000, fetchImpl)).resolves.toBe("Where?");
    const init = (fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect(JSON.parse(String(init.body)).input).toBe("Wohin?");
  });

  it("liefert null bei Fehlern von OpenAI", async () => {
    const fetchImpl = jest.fn(async () => new Response("{}", { status: 500 }));
    await expect(requestTitleTranslation("sk-test", "Wohin?", "en", "m", 1000, fetchImpl)).resolves.toBeNull();
  });

  it("ohne Betreiber-Key wird nicht uebersetzt", () => {
    const before = process.env.TITLE_OPENAI_API_KEY;
    delete process.env.TITLE_OPENAI_API_KEY;
    expect(titleTranslationKey()).toBeNull();
    process.env.TITLE_OPENAI_API_KEY = " sk-x ";
    expect(titleTranslationKey()).toBe("sk-x");
    if (before === undefined) delete process.env.TITLE_OPENAI_API_KEY;
    else process.env.TITLE_OPENAI_API_KEY = before;
  });
});

describe("Uebersetzen beim Laden der Seite", () => {
  it("nimmt die gespeicherte Uebersetzung ohne neue Anfrage", async () => {
    const { deps: d } = deps();
    const result = await translatedTitle("Wohin?", "en", { en: { source: "Wohin?", text: "Where?" } }, d);
    expect(result).toBe("Where?");
    expect(d.translate).not.toHaveBeenCalled();
  });

  it("uebersetzt neu und speichert die Uebersetzung", async () => {
    const { deps: d, stored } = deps();
    await expect(translatedTitle("Wohin?", "en", {}, d)).resolves.toBe("Where do we go next?");
    expect(stored).toEqual([{ locale: "en", source: "Wohin?", text: "Where do we go next?" }]);
  });

  it("uebersetzt neu, wenn sich der Titel geaendert hat", async () => {
    const { deps: d } = deps();
    await translatedTitle("Wohin jetzt?", "en", { en: { source: "Wohin?", text: "Where?" } }, d);
    expect(d.translate).toHaveBeenCalledWith("Wohin jetzt?", "en");
  });

  it("speichert Fehler nie und zeigt dann das Original", async () => {
    const { deps: d, stored } = deps({ translate: jest.fn(async () => null) });
    await expect(translatedTitle("Wohin?", "en", {}, d)).resolves.toBeNull();
    const { deps: d2, stored: stored2 } = deps({ translate: jest.fn(async () => Promise.reject(new Error("x"))) });
    await expect(translatedTitle("Wohin?", "en", {}, d2)).resolves.toBeNull();
    expect(stored).toEqual([]);
    expect(stored2).toEqual([]);
  });

  it("ohne Key: keine Anfrage, Original", async () => {
    const { deps: d } = deps({ translate: null });
    await expect(translatedTitle("Wohin?", "en", {}, d)).resolves.toBeNull();
  });

  it("zeigt die Uebersetzung auch, wenn das Speichern scheitert", async () => {
    const { deps: d } = deps({ store: jest.fn(async () => Promise.reject(new Error("db"))) });
    await expect(translatedTitle("Wohin?", "en", {}, d)).resolves.toBe("Where do we go next?");
  });

  it("wartet nicht zu lange: zeigt das Original und speichert im Hintergrund", async () => {
    let finish: (value: string) => void = () => {};
    const { deps: d, stored, later } = deps({
      translate: jest.fn(() => new Promise<string>((resolve) => (finish = resolve))),
      waitMs: 10,
    });
    await expect(translatedTitle("Wohin?", "fr", {}, d)).resolves.toBeNull();
    expect(later).toHaveLength(1);
    finish("Où ?");
    await later[0]();
    expect(stored).toEqual([{ locale: "fr", source: "Wohin?", text: "Où ?" }]);
  });

  it("getPoll uebersetzt den gefilterten Titel mit dem Betreiber-Key", () => {
    const actions = read("app/poll/[token]/actions.ts");
    expect(actions).toMatch(/title_translations/);
    expect(actions).toMatch(/translatedTitle\(\s*shownTitle,/);
    expect(actions).toMatch(/titleTranslationKey\(\)/);
    expect(read("supabase/migrations/0022_poll_title_translations.sql")).toMatch(
      /add column if not exists title_translations jsonb not null default/,
    );
  });
});

describe("Datenschutzerklaerung", () => {
  it.each([
    ["de", PrivacyPolicyDe, /Übersetzung der Hauptfrage/],
    ["en", PrivacyPolicyEn, /Translation of the main question/],
    ["es", PrivacyPolicyEs, /Traducción de la pregunta principal/],
    ["fr", PrivacyPolicyFr, /Traduction de la question principale/],
  ])("nennt die Uebersetzung der Hauptfrage (%s)", (_locale, Policy, pattern) => {
    const html = renderToStaticMarkup(createElement(Policy));
    expect(html).toMatch(pattern);
    expect(html).toMatch(/OpenAI OpCo, LLC<\/strong>/);
  });
});
