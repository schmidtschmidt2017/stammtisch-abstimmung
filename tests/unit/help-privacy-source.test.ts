import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import DatenschutzPage from "@/app/(standard)/datenschutz/page";
import { htmlToSections } from "@/lib/help/documents";

/*
 * 015/FR-003: Der Index nimmt die echte Datenschutz-Seite - keine zweite
 * Fassung. Dieser Test rendert sie wie der Aufbau-Befehl.
 */

const sections = htmlToSections(renderToStaticMarkup(createElement(DatenschutzPage)));

describe("Datenschutzerklaerung als Quelle der Hilfe", () => {
  it("liefert alle Abschnitte, beginnend mit dem Verantwortlichen", () => {
    expect(sections.length).toBeGreaterThanOrEqual(11);
    expect(sections[0].heading).toBe("1. Verantwortlicher");
  });

  it("enthaelt die Speicherdauer mit den Konstanten aus lib/legal.ts", () => {
    const retention = sections.find((s) => s.heading === "8. Speicherdauer");
    expect(retention?.text).toContain("6 Monate");
  });

  it("hat keinen leeren Abschnitt", () => {
    for (const section of sections) {
      expect(section.heading.trim()).not.toBe("");
      expect(section.text.trim()).not.toBe("");
    }
  });
});

describe("Datenschutzerklaerung nennt die Hilfe (FR-033)", () => {
  it("Abschnitt 6 heisst '... KI-Zusammenfassung und Hilfe' und beschreibt die Hilfe", () => {
    const six = sections.find((s) => s.heading.startsWith("6."));
    expect(six?.heading).toBe("6. Benachrichtigung an den Betreiber, KI-Zusammenfassung und Hilfe");
    expect(six?.text).toContain("Hilfe im Organisator-Bereich");
  });

  it("Speicherdauer und Empfaenger nennen die Hilfe-Fragen", () => {
    expect(sections.find((s) => s.heading === "8. Speicherdauer")?.text).toContain("Hilfe-Fragen");
    expect(sections.find((s) => s.heading.startsWith("7."))?.text).toContain("Frage an die Hilfe");
  });
});

describe("Datenschutzerklaerung ohne zerrissene Woerter", () => {
  it("ein Zeilenumbruch nach einem Bindestrich trennt kein Wort (frueher 'Sicherungs- kopien')", () => {
    const text = sections.map((s) => s.text).join("\n");
    // Erlaubt bleibt der Ergaenzungsstrich wie in "Vor- und Nachname".
    const broken = text.match(/\p{L}- (?!und\b|oder\b|bzw\.|sowie\b)\p{Ll}+/gu) ?? [];
    expect(broken).toEqual([]);
    expect(sections.find((s) => s.heading === "8. Speicherdauer")?.text).toContain("Sicherungskopien der Datenbank");
  });
});
