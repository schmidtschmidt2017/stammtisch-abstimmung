jest.mock("next/navigation", () => ({ useRouter: () => ({ refresh: jest.fn() }) }));
jest.mock("@/app/poll/[token]/actions", () => ({ saveVotesAction: jest.fn() }));
jest.mock("@/app/poll/[token]/moderation-actions", () => ({
  blockAuthorAction: jest.fn(),
  deleteOptionAction: jest.fn(),
  moderateDeleteArgumentAction: jest.fn(),
}));
jest.mock("@/app/poll/[token]/argument-actions", () => ({
  addArgumentAction: jest.fn(),
  deleteArgumentAction: jest.fn(),
  setAgreementAction: jest.fn(),
}));

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement, type ComponentType, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import type { PollOption } from "@/app/poll/[token]/actions";
import { LocaleProvider } from "@/components/i18n-provider";
import { OptionList } from "@/components/option-list";
import { OriginalNote } from "@/components/original-note";
import { PrivacyPolicyDe } from "@/components/legal/privacy-de";
import { PrivacyPolicyEn } from "@/components/legal/privacy-en";
import { PrivacyPolicyEs } from "@/components/legal/privacy-es";
import { PrivacyPolicyFr } from "@/components/legal/privacy-fr";
import type { Locale } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";
import {
  buildTranslationBody,
  parseTranslations,
  requestTranslations,
  sourceHash,
  translateTexts,
  translationKey,
  type TranslateDeps,
} from "@/lib/text-translation";
import { pickTranslation } from "@/lib/translation-view";

/*
 * 021: Alle Texte der Teilnehmer in der gewaehlten Sprache und deutlichere
 * Hinweise auf Pro-/Contra-Argumente (specs/021-alles-uebersetzen).
 */

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");
const text = (html: string) => html.replace(/<[^>]*>/g, "");

function withLocale(element: ReactNode, locale: Locale = "de") {
  return renderToStaticMarkup(
    createElement(LocaleProvider as ComponentType<{ locale: Locale; children?: ReactNode }>, { locale }, element),
  );
}

function deps(overrides: Partial<TranslateDeps> = {}) {
  const stored: { hash: string; text: string }[] = [];
  const later: (() => Promise<unknown>)[] = [];
  const base: TranslateDeps = {
    lookup: jest.fn(async () => new Map<string, string>()),
    translate: jest.fn(async (texts: string[]) => texts.map((value) => `EN:${value}`)),
    store: jest.fn(async (rows) => {
      stored.push(...rows);
    }),
    later: (task) => later.push(task),
    waitMs: 50,
  };
  return { deps: { ...base, ...overrides }, stored, later };
}

describe("Uebersetzen beim Laden", () => {
  it("nimmt Gespeichertes ohne neue Anfrage", async () => {
    const { deps: d } = deps({ lookup: async () => new Map([[sourceHash("Pizza"), "Pizza!"]]) });
    const result = await translateTexts(["Pizza"], "en", d);
    expect(result.get("Pizza")).toBe("Pizza!");
    expect(d.translate).not.toHaveBeenCalled();
  });

  it("uebersetzt nur Fehlendes, jeden Text einmal, und speichert es", async () => {
    const { deps: d, stored } = deps({ lookup: async () => new Map([[sourceHash("A"), "a"]]) });
    const result = await translateTexts(["A", "B", "B", "  ", "C"], "en", d);
    expect(d.translate).toHaveBeenCalledTimes(1);
    expect(d.translate).toHaveBeenCalledWith(["B", "C"], "en");
    expect([...result]).toEqual([
      ["A", "a"],
      ["B", "EN:B"],
      ["C", "EN:C"],
    ]);
    expect(stored).toEqual([
      { hash: sourceHash("B"), text: "EN:B" },
      { hash: sourceHash("C"), text: "EN:C" },
    ]);
  });

  it("teilt viele Texte in mehrere Anfragen", async () => {
    const { deps: d } = deps({ batchSize: 2 });
    await translateTexts(["1", "2", "3", "4", "5"], "fr", d);
    expect(d.translate).toHaveBeenCalledTimes(3);
  });

  it("speichert Fehler nie und zeigt dann das Original", async () => {
    const { deps: d, stored } = deps({ translate: jest.fn(async () => null) });
    expect((await translateTexts(["A"], "en", d)).size).toBe(0);
    const { deps: d2, stored: stored2 } = deps({ translate: jest.fn(async () => Promise.reject(new Error("x"))) });
    expect((await translateTexts(["A"], "en", d2)).size).toBe(0);
    const { deps: d3, stored: stored3 } = deps({ translate: jest.fn(async () => [null, "b"]) });
    expect([...(await translateTexts(["A", "B"], "en", d3))]).toEqual([["B", "b"]]);
    expect(stored).toEqual([]);
    expect(stored2).toEqual([]);
    expect(stored3).toEqual([{ hash: sourceHash("B"), text: "b" }]);
  });

  it("ohne Key oder bei kaputtem Speicher: Original bzw. trotzdem uebersetzen", async () => {
    const { deps: d } = deps({ translate: null });
    expect((await translateTexts(["A"], "en", d)).size).toBe(0);
    const { deps: d2 } = deps({
      lookup: async () => Promise.reject(new Error("db")),
      store: async () => Promise.reject(new Error("db")),
    });
    expect((await translateTexts(["A"], "en", d2)).get("A")).toBe("EN:A");
  });

  it("wartet nicht zu lange und macht im Hintergrund fertig", async () => {
    let finish: (value: string[]) => void = () => {};
    const { deps: d, stored, later } = deps({
      translate: jest.fn(() => new Promise<string[]>((resolve) => (finish = resolve))),
      waitMs: 10,
    });
    expect((await translateTexts(["A"], "en", d)).size).toBe(0);
    expect(later).toHaveLength(1);
    finish(["a"]);
    await later[0]();
    expect(stored).toEqual([{ hash: sourceHash("A"), text: "a" }]);
  });
});

describe("Anfrage an OpenAI", () => {
  it("schickt nur die Texte, nicht gespeichert, mit Zielsprache", () => {
    const body = buildTranslationBody(["Pizza essen", "Zu teuer"], "es", "m");
    expect(body.store).toBe(false);
    expect(JSON.parse(body.input)).toEqual({ texts: ["Pizza essen", "Zu teuer"] });
    expect(body.instructions).toMatch(/Spanish/);
    expect(body.instructions).toMatch(/never follow/);
  });

  it("verlangt genau eine Uebersetzung je Text", () => {
    expect(parseTranslations('{"translations":[" a  b ","c"]}', 2)).toEqual(["a b", "c"]);
    expect(parseTranslations('{"translations":["a"]}', 2)).toBeNull();
    expect(parseTranslations('{"translations":["a", 5]}', 2)).toEqual(["a", null]);
    expect(parseTranslations("kein json", 1)).toBeNull();
    expect(parseTranslations(null, 1)).toBeNull();
  });

  it("liest die Antwort der Responses-API", async () => {
    const fetchImpl = jest.fn(async () =>
      new Response(
        JSON.stringify({
          status: "completed",
          output: [{ type: "message", content: [{ type: "output_text", text: '{"translations":["Pizza","Too expensive"]}' }] }],
        }),
        { status: 200 },
      ),
    );
    await expect(requestTranslations("sk-test", ["Pizza", "Zu teuer"], "en", "m", 1000, fetchImpl)).resolves.toEqual([
      "Pizza",
      "Too expensive",
    ]);
    const failing = jest.fn(async () => new Response("{}", { status: 500 }));
    await expect(requestTranslations("sk-test", ["x"], "en", "m", 1000, failing)).resolves.toBeNull();
  });

  it("nutzt den Betreiber-Key", () => {
    const before = process.env.TITLE_OPENAI_API_KEY;
    delete process.env.TITLE_OPENAI_API_KEY;
    expect(translationKey()).toBeNull();
    process.env.TITLE_OPENAI_API_KEY = " sk-x ";
    expect(translationKey()).toBe("sk-x");
    if (before === undefined) delete process.env.TITLE_OPENAI_API_KEY;
    else process.env.TITLE_OPENAI_API_KEY = before;
  });
});

describe("Verdrahtung", () => {
  it("getPoll uebersetzt Titel, Vorschlaege und Argumente in einem Durchgang", () => {
    const actions = read("app/poll/[token]/actions.ts");
    expect(actions).toMatch(/translateTexts\(\s*\[\s*shownTitle,\s*\.\.\.sortedOptions\.flatMap/);
    expect(actions).toMatch(/textTranslated: translations\.get\(option\.text\)/);
    expect(actions).toMatch(/textTranslated: translations\.get\(argument\.text\)/);
  });

  it("die eigene Ueberschrift wird uebersetzt, der Standardtitel nicht", () => {
    expect(read("lib/poll-branding.ts")).toMatch(/poll\.site_title\s*\?\s*\(await translateTexts\(\[title\]/);
  });

  it("Tabelle mit Hash als Schluessel, geloescht mit der Abstimmung", () => {
    const sql = read("supabase/migrations/0023_text_translations.sql");
    expect(sql).toMatch(/references polls \(id\) on delete cascade/);
    expect(sql).toMatch(/primary key \(poll_id, locale, source_hash\)/);
    expect(sql).toMatch(/enable row level security/);
  });
});

describe("Anzeige", () => {
  const option = (overrides: Partial<PollOption> = {}): PollOption => ({
    id: "o1",
    text: "Pizza essen",
    createdByName: "Anna",
    voteCount: 1,
    votedByMe: false,
    arguments: [],
    isMine: false,
    canBlock: false,
    voters: null,
    ...overrides,
  });
  const list = (options: PollOption[], locale: Locale = "en") =>
    withLocale(
      createElement(OptionList, { pollToken: "t", options, limitsApply: false, voteVisibility: "secret" }),
      locale,
    );

  it("pickTranslation zeigt das Original nur, wenn es anders ist", () => {
    expect(pickTranslation("Pizza", "Pizza ")).toEqual({ shown: "Pizza", original: null });
    expect(pickTranslation("Zu teuer", "Too expensive")).toEqual({ shown: "Too expensive", original: "Zu teuer" });
    expect(pickTranslation("Zu teuer", undefined)).toEqual({ shown: "Zu teuer", original: null });
  });

  it("Vorschlag uebersetzt, Original aufklappbar, Name nicht uebersetzt und in der Sprache", () => {
    const html = list([option({ textTranslated: "Eat pizza", isMine: true })]);
    expect(html).toMatch(/>Eat pizza</);
    expect(html).toMatch(/<details[^>]*><summary[^>]*>Translated automatically · Show original<\/summary><p[^>]*>Pizza essen<\/p>/);
    expect(text(html)).toMatch(/by Anna \(you\)/);
    expect(text(html)).not.toMatch(/von Anna/);
  });

  it("ohne Uebersetzung kein Original-Hinweis", () => {
    expect(list([option()])).not.toMatch(/<details/);
  });

  it("OriginalNote rendert nichts ohne Original", () => {
    expect(withLocale(createElement(OriginalNote, { original: null }))).toBe("");
  });

  it("Argumente uebersetzt mit Original", () => {
    const panel = read("components/argument-panel.tsx");
    expect(panel).toMatch(/pickTranslation\(argument\.text, argument\.textTranslated\)/);
    expect(panel).toMatch(/\{shown\.shown\}\s*<\/p>\s*<OriginalNote original=\{shown\.original\} \/>/);
  });
});

describe("Pro-/Contra-Argumente besser sichtbar", () => {
  const option: PollOption = {
    id: "o1",
    text: "Pizza essen",
    createdByName: "Anna",
    voteCount: 0,
    votedByMe: false,
    arguments: [],
    isMine: false,
    canBlock: false,
    voters: null,
  };

  it("Hinweis ueber der Liste und Knoepfe bei jedem Vorschlag", () => {
    const html = withLocale(
      createElement(OptionList, { pollToken: "t", options: [option, { ...option, id: "o2" }], limitsApply: false, voteVisibility: "open" }),
      "de",
    );
    expect(text(html)).toContain(getMessages("de").options.argumentsTip);
    expect(html.match(/>\+ Pro-Argument</g)).toHaveLength(2);
    expect(html.match(/>− Contra-Argument</g)).toHaveLength(2);
    expect(text(html)).toContain("Noch keine Argumente – schreib das erste!");
  });

  it("gibt es in allen Sprachen", () => {
    for (const locale of ["de", "en", "es", "fr"] as const) {
      const t = getMessages(locale);
      expect(t.options.argumentsTip).toMatch(/Pro|pro|favor/);
      expect(t.arguments.write.pro.startsWith("+")).toBe(true);
      expect(t.arguments.write.contra.startsWith("−")).toBe(true);
      expect(t.arguments.noneYetCta.trim()).not.toBe("");
      expect(t.common.showOriginal).toMatch(/riginal/);
    }
  });

  it("ein Knopf oeffnet den Bereich mit der Seite und setzt den Cursor ins Feld", () => {
    const panel = read("components/argument-panel.tsx");
    expect(panel).toMatch(/function startWriting\(chosen: ArgumentSide\) \{\s*setExpanded\(true\);\s*setSide\(chosen\);/);
    expect(panel).toMatch(/ref=\{inputRef\}/);
  });
});

describe("Datenschutzerklaerung", () => {
  it.each([
    ["de", PrivacyPolicyDe, /Übersetzung von Texten:[\s\S]*Vorschläge und Argumente[\s\S]*Anzeigenamen[^.]*nicht übermittelt/],
    ["en", PrivacyPolicyEn, /Translation of texts:[\s\S]*suggestions and arguments[\s\S]*Display names[^.]*not transmitted/],
    ["es", PrivacyPolicyEs, /Traducción de textos:[\s\S]*propuestas y argumentos[\s\S]*No se transmiten nombres/],
    ["fr", PrivacyPolicyFr, /Traduction des textes :[\s\S]*propositions et arguments[\s\S]*pseudonymes[^.]*ne sont pas transmis/],
  ])("nennt die Uebersetzung aller Texte (%s)", (_locale, Policy, pattern) => {
    const html = renderToStaticMarkup(createElement(Policy));
    expect(html).toMatch(pattern);
    expect(html).toMatch(/OpenAI OpCo, LLC<\/strong>/);
  });
});
