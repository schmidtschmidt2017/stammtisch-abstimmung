jest.mock("next/headers", () => ({ headers: jest.fn(), cookies: jest.fn() }));

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { cookies, headers } from "next/headers";

import { setLocaleAction } from "@/app/locale-actions";
import { PrivacyPolicyDe } from "@/components/legal/privacy-de";
import { PrivacyPolicyEn } from "@/components/legal/privacy-en";
import { PrivacyPolicyEs } from "@/components/legal/privacy-es";
import { PrivacyPolicyFr } from "@/components/legal/privacy-fr";
import { defaultSiteTitle, normalizeSiteTitle, resolveSiteTitle } from "@/lib/branding";
import { helpMinSimilarity, HELP_MIN_SIMILARITY } from "@/lib/help/chain";
import { buildHelpAnswerBody } from "@/lib/help/openai";
import { helpInstructions, HELP_INSTRUCTIONS } from "@/lib/help/prompt";
import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, readLocale } from "@/lib/i18n/config";
import { getLocale } from "@/lib/i18n/server";
import { buildResultEmail, type PollResult } from "@/lib/result-mail";
import { buildSummaryRequest } from "@/lib/ai-summary";
import { buildSummaryText } from "@/lib/summary";

/*
 * 018: Sprachumschaltung - Umschalten, Mail, Kopfzeile, Rechtstexte, KI und
 * Hilfe (specs/018-sprachumschaltung).
 */

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

describe("Umschalten merkt sich die Sprache (FR-003)", () => {
  const set = jest.fn();
  beforeEach(() => {
    set.mockReset();
    (cookies as jest.Mock).mockResolvedValue({ set, get: jest.fn() });
  });

  it("setzt das Cookie sprache fuer ein Jahr, nur fuer den Server lesbar", async () => {
    await expect(setLocaleAction("fr")).resolves.toEqual({ ok: true });
    expect(set).toHaveBeenCalledWith(
      LOCALE_COOKIE,
      "fr",
      expect.objectContaining({ maxAge: LOCALE_COOKIE_MAX_AGE, path: "/", sameSite: "lax", httpOnly: true }),
    );
  });

  it("ignoriert unbekannte Sprachen", async () => {
    await expect(setLocaleAction("it")).resolves.toEqual({ ok: false });
    await expect(setLocaleAction("__proto__")).resolves.toEqual({ ok: false });
    expect(set).not.toHaveBeenCalled();
  });

  it("die Kopfzeile bietet den Umschalter an", () => {
    expect(read("components/site-header.tsx")).toMatch(/<LanguageSwitcher \/>/);
    expect(read("components/language-switcher.tsx")).toMatch(/setLocaleAction\(next\)[\s\S]{0,80}router\.refresh\(\)/);
    expect(read("app/layout.tsx")).toMatch(/<html lang=\{locale\}>/);
  });
});

describe("Sprache einer Anfrage (FR-002)", () => {
  function request(cookie: string | undefined, acceptLanguage: string | null) {
    (cookies as jest.Mock).mockResolvedValue({ get: () => (cookie ? { value: cookie } : undefined) });
    (headers as jest.Mock).mockResolvedValue({ get: () => acceptLanguage });
  }

  it("Cookie vor Browsersprache vor Deutsch", async () => {
    request("es", "en-US,en;q=0.9");
    await expect(getLocale()).resolves.toBe("es");
    request(undefined, "fr-CH,fr;q=0.9");
    await expect(getLocale()).resolves.toBe("fr");
    request("xx", "it-IT");
    await expect(getLocale()).resolves.toBe("de");
  });

  it("gespeicherte Werte: Unbekanntes wird Deutsch", () => {
    expect(readLocale("en")).toBe("en");
    expect(readLocale(null)).toBe("de");
    expect(readLocale("klingonisch")).toBe("de");
  });
});

describe("Kopfzeile ohne eigenen Titel (FR-004)", () => {
  it("zeigt den Standardtitel der Sprache", () => {
    expect(resolveSiteTitle(null, "en")).toBe("Stammtisch Poll");
    expect(resolveSiteTitle(null)).toBe("Stammtisch-Abstimmung");
    expect(resolveSiteTitle("Grillabend", "fr")).toBe("Grillabend");
  });

  it("der Standardtitel einer anderen Sprache wird nicht als eigener Titel gespeichert", () => {
    expect(normalizeSiteTitle(defaultSiteTitle("es"))).toEqual({ value: null });
    expect(normalizeSiteTitle("Stammtisch Poll")).toEqual({ value: null });
  });
});

describe("Ergebnis-Mail in der Sprache des Organisators (FR-007)", () => {
  const result: PollResult = {
    title: "Trip",
    endsAt: new Date("2026-09-29T17:30:00Z"),
    url: "https://example.test/poll/abc",
    options: [
      {
        text: "Hike",
        createdByName: "Ben",
        voteCount: 1,
        arguments: [{ side: "contra", text: "Rain", createdByName: "Cem", agreementCount: 2 }],
      },
    ],
  };

  it("Englisch: Betreff, Zeit und Argumente", () => {
    const email = buildResultEmail(result, "en");
    expect(email.subject).toBe("Result: Trip");
    expect(email.text).toContain("29/09/2026");
    expect(email.text).toContain("1 vote");
    expect(email.text).toContain("Con: Rain");
    expect(email.text).not.toMatch(/Stimme|Abstimmung/);
    expect(email.html).toContain("<strong>Trip</strong>");
  });

  it("ohne Angabe wie bisher deutsch", () => {
    expect(buildResultEmail(result).subject).toBe("Ergebnis: Trip");
  });

  it("die Sprache wird gespeichert und beim Versand gelesen", () => {
    expect(read("app/actions.ts")).toMatch(/vote_visibility: voteVisibility,\s*locale,/);
    expect(read("app/actions.ts")).toMatch(/defaultOrganizerName\(locale\)/);
    expect(read("app/poll/[token]/actions.ts")).toMatch(/organizer_email: email, locale: await getLocale\(\)/);
    expect(read("lib/result-mail-send.ts")).toMatch(/vote_visibility, locale"/);
    expect(read("lib/result-mail-send.ts")).toMatch(/readLocale\(poll\.locale\)\)/);
    const migration = read("supabase/migrations/0021_poll_locale.sql");
    expect(migration).toMatch(/add column if not exists locale text not null default 'de'/);
    expect(migration).toMatch(/check \(locale in \('de', 'en', 'es', 'fr'\)\)/);
  });
});

describe("Text zum Teilen (FR-006)", () => {
  it("in der eingestellten Sprache", () => {
    const text = buildSummaryText({
      title: "Trip",
      url: "https://example.test/poll/abc",
      options: [{ text: "Hike", voteCount: 2 }],
      ended: false,
      at: new Date("2026-09-29T17:30:00Z"),
      locale: "es",
    });
    expect(text).not.toMatch(/Zwischenstand|Stimmen/);
    expect(text).toContain("2 votos");
  });
});

describe("Datenschutzerklaerung in vier Sprachen (FR-010)", () => {
  const html = {
    de: renderToStaticMarkup(createElement(PrivacyPolicyDe)),
    en: renderToStaticMarkup(createElement(PrivacyPolicyEn)),
    es: renderToStaticMarkup(createElement(PrivacyPolicyEs)),
    fr: renderToStaticMarkup(createElement(PrivacyPolicyFr)),
  };

  it("alle Fassungen nennen das Cookie sprache und haben 11 Abschnitte", () => {
    for (const markup of Object.values(html)) {
      expect(markup).toContain(`>${LOCALE_COOKIE}</dt>`);
      expect(markup.match(/<h2/g)).toHaveLength(11);
    }
  });

  it("Uebersetzungen verweisen auf die verbindliche deutsche Fassung, die deutsche nicht", () => {
    expect(html.en).toMatch(/German<\/span> version is legally binding/);
    expect(html.es).toContain("Jurídicamente vinculante es la versión alemana");
    expect(html.fr).toContain("Seule la version allemande fait foi");
    expect(html.de).not.toContain('role="note"');
  });

  it("die Seite waehlt die Fassung nach Sprache, der Hilfe-Index nimmt die deutsche", () => {
    expect(read("app/(standard)/datenschutz/page.tsx")).toMatch(/POLICIES\[await getLocale\(\)\]/);
    expect(read("scripts/help-script-env.ts")).toMatch(/createElement\(PrivacyPolicyDe\)/);
  });
});

describe("KI-Zusammenfassung in der eingestellten Sprache (FR-008)", () => {
  it("die Anfrage an n8n nennt die Sprache", () => {
    const request = buildSummaryRequest({ title: "T", ended: false, options: [], language: "en" });
    expect(request.language).toBe("en");
    expect(buildSummaryRequest({ title: "T", ended: false, options: [] })).not.toHaveProperty("language");
    expect(read("app/poll/[token]/ai-summary-actions.ts")).toMatch(/language = await getLocale\(\)/);
  });
});

describe("Hilfe antwortet in der eingestellten Sprache (FR-009)", () => {
  it("Anweisung nennt die Sprache, Deutsch bleibt unveraendert", () => {
    expect(helpInstructions("es")).toContain("Antworte auf Spanisch,");
    expect(helpInstructions("de")).toBe(HELP_INSTRUCTIONS);
    const body = buildHelpAnswerBody("How long?", [], "m", "en");
    expect(body.instructions).toContain("Antworte auf Englisch,");
    expect(body.text.format.schema.properties.answer.description).toContain("Englisch");
  });

  it("fremdsprachige Fragen nutzen die eigene, gemessene Schwelle", () => {
    expect(helpMinSimilarity("de")).toBe(HELP_MIN_SIMILARITY);
    expect(helpMinSimilarity("fr")).toBeLessThan(HELP_MIN_SIMILARITY);
    expect(helpMinSimilarity("fr")).toBeGreaterThan(0.2);
    expect(read("app/poll/[token]/help-actions.ts")).toMatch(/createHelpChainDeps\(\{[^}]*language \}\)/);
  });
});

