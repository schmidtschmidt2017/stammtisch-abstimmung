import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import {
  DEFAULT_LOCALE,
  INTL_LOCALE,
  isLocale,
  LOCALE_COOKIE,
  LOCALE_NAMES,
  LOCALES,
  matchAcceptLanguage,
  resolveLocale,
} from "@/lib/i18n/config";
import { getMessages, MESSAGES } from "@/lib/i18n/messages";
import { formatBerlin } from "@/lib/poll-end";

/*
 * 018: Sprachumschaltung (specs/018-sprachumschaltung). Erkennung der
 * Sprache, vollstaendige Woerterbuecher und keine festen deutschen Texte
 * mehr in den Komponenten.
 */

describe("Sprachen und Erkennung (FR-001, FR-002)", () => {
  it("bietet Deutsch, Englisch, Spanisch und Franzoesisch, Standard Deutsch", () => {
    expect(LOCALES).toEqual(["de", "en", "es", "fr"]);
    expect(DEFAULT_LOCALE).toBe("de");
    expect(LOCALE_COOKIE).toBe("sprache");
    expect(LOCALE_NAMES).toEqual({ de: "Deutsch", en: "English", es: "Español", fr: "Français" });
    expect(Object.keys(INTL_LOCALE).sort()).toEqual([...LOCALES].sort());
  });

  it("isLocale kennt nur die vier Sprachen", () => {
    expect(isLocale("en")).toBe(true);
    expect(isLocale("EN")).toBe(false);
    expect(isLocale("it")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });

  it("liest Accept-Language mit Gewichten und Regionen", () => {
    expect(matchAcceptLanguage("en-US,en;q=0.9")).toBe("en");
    expect(matchAcceptLanguage("fr-CH, fr;q=0.9, de;q=0.8")).toBe("fr");
    expect(matchAcceptLanguage("it-IT,it;q=0.9,es;q=0.5,de;q=0.4")).toBe("es");
    expect(matchAcceptLanguage("de;q=0.2, en;q=0.8")).toBe("en");
    expect(matchAcceptLanguage("ES")).toBe("es");
    expect(matchAcceptLanguage("it, pl")).toBeNull();
    expect(matchAcceptLanguage("en;q=0")).toBeNull();
    expect(matchAcceptLanguage("*")).toBeNull();
    expect(matchAcceptLanguage("")).toBeNull();
    expect(matchAcceptLanguage(null)).toBeNull();
  });

  it("Cookie vor Browsersprache vor Deutsch", () => {
    expect(resolveLocale("fr", "en-US")).toBe("fr");
    expect(resolveLocale("xx", "en-US")).toBe("en");
    expect(resolveLocale(undefined, "es-ES,es;q=0.9")).toBe("es");
    expect(resolveLocale(undefined, "it-IT")).toBe("de");
    expect(resolveLocale(undefined, undefined)).toBe("de");
  });
});

/** Schluessel-Pfade eines Woerterbuchs: Texte als "string", Funktionen mit Anzahl der Parameter. */
function shape(value: unknown, path = ""): string[] {
  if (typeof value === "string") return [`${path}:string`];
  if (typeof value === "function") return [`${path}:fn${value.length}`];
  if (Array.isArray(value)) return value.flatMap((item, index) => shape(item, `${path}[${index}]`));
  if (value && typeof value === "object") {
    return Object.keys(value)
      .sort()
      .flatMap((key) => shape((value as Record<string, unknown>)[key], path ? `${path}.${key}` : key));
  }
  return [`${path}:${typeof value}`];
}

/** Alle Texte eines Woerterbuchs (Funktionen mit Beispielwerten aufgerufen). */
function texts(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (typeof value === "function") {
    const sample = [3, 5, 7].slice(0, value.length);
    try {
      return texts((value as (...args: unknown[]) => unknown)(...sample));
    } catch {
      return [];
    }
  }
  if (value && typeof value === "object") return Object.values(value).flatMap(texts);
  return [];
}

const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

describe("Woerterbuecher (FR-005)", () => {
  const base = shape(MESSAGES.de);

  it.each(LOCALES)("%s hat dieselben Schluessel und Funktionen wie Deutsch", (locale) => {
    expect(shape(MESSAGES[locale])).toEqual(base);
  });

  it.each(LOCALES)("%s hat keine leeren Texte", (locale) => {
    for (const text of texts(MESSAGES[locale])) expect(text.trim()).not.toBe("");
  });

  it("getMessages liefert das Woerterbuch der Sprache", () => {
    expect(getMessages("en")).toBe(MESSAGES.en);
    expect(getMessages("de").common.save).toBe("Speichern");
    expect(getMessages("en").common.save).toBe("Save");
    expect(getMessages("es").common.save).toBe("Guardar");
    expect(getMessages("fr").common.save).toBe("Enregistrer");
  });

  it("Uebersetzungen sind wirklich uebersetzt (nicht deutsch kopiert)", () => {
    const german = new Set(texts(MESSAGES.de).filter((text) => /[äöüß]/i.test(text)));
    for (const locale of ["en", "es", "fr"] as const) {
      const copied = texts(MESSAGES[locale]).filter((text) => german.has(text));
      expect({ locale, copied }).toEqual({ locale, copied: [] });
    }
  });

  it("Platzhalter {name} stimmen in allen Sprachen ueberein", () => {
    const collect = (value: unknown, path = ""): [string, string][] => {
      if (typeof value === "string") return [[path, value]];
      if (value && typeof value === "object" && !Array.isArray(value)) {
        return Object.entries(value).flatMap(([key, child]) => collect(child, path ? `${path}.${key}` : key));
      }
      return [];
    };
    const reference = new Map(collect(MESSAGES.de));
    for (const locale of LOCALES) {
      for (const [path, text] of collect(MESSAGES[locale])) {
        expect({ path, locale, found: placeholders(text) }).toEqual({
          path,
          locale,
          found: placeholders(reference.get(path) ?? ""),
        });
      }
    }
  });
});

describe("Datum in der Sprache, Zeit in Berlin (FR-006)", () => {
  const date = new Date("2026-09-29T17:30:00Z");
  it("formatiert je Sprache, immer deutsche Zeit", () => {
    expect(formatBerlin(date, false, "de")).toBe("Di., 29.09.2026, 19:30 Uhr");
    expect(formatBerlin(date, false, "en")).toMatch(/^Tue,? 29\/09\/2026,? 19:30$/);
    expect(formatBerlin(date, false, "es")).toMatch(/29\/09\/2026,? 19:30$/);
    expect(formatBerlin(date, false, "fr")).toMatch(/29\/09\/2026,? 19:30$/);
    expect(formatBerlin(date, true, "en")).toMatch(/19:30:00$/);
  });
});

describe("Keine festen deutschen Texte in den Komponenten (FR-005)", () => {
  const root = process.cwd();
  const files = [
    ...readdirSync(join(root, "components"))
      .filter((name) => name.endsWith(".tsx"))
      .map((name) => `components/${name}`),
    "app/(standard)/page.tsx",
    "app/(standard)/betreiber/page.tsx",
    "app/not-found.tsx",
    "app/layout.tsx",
    "app/poll/[token]/page.tsx",
    "app/poll/[token]/layout.tsx",
  ];
  // Rechtstexte (components/legal/*) sind eigene Fassungen je Sprache.

  /** Quelltext ohne Kommentare. */
  const code = (file: string) =>
    readFileSync(join(root, file), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
      .replace(/^\s*\/\/.*$/gm, "")
      .replace(/\s\/\/ .*$/gm, "");

  it.each(files)("%s enthaelt keine Umlaute oder deutschen UI-Woerter", (file) => {
    const source = code(file);
    const umlauts = source.match(/[^\n]*[äöüÄÖÜß][^\n]*/g) ?? [];
    expect(umlauts).toEqual([]);
    const words = source.match(/>\s*(Speichern|Weiter|Zurück|Hinzufügen|Abstimmung|Löschen|Entfernen|Ändern)\s*</g) ?? [];
    expect(words).toEqual([]);
  });
});
