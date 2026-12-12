import { readFileSync } from "node:fs";
import { join } from "node:path";

import { parseMarkdownSections } from "@/lib/help/documents";

/*
 * 015/FR-002: Das Produkthandbuch ist fuer Organisatoren und Teilnehmer
 * geschrieben und enthaelt keine Interna (data-model.md 9).
 */

const markdown = readFileSync(join(process.cwd(), "content/hilfe/produkthandbuch.md"), "utf8");
const sections = parseMarkdownSections(markdown);

const HEADINGS = [
  // Einleitung unter der #-Ueberschrift wird seit dem Code-Review (T056) mit indexiert.
  "Produkthandbuch – Stammtisch-Abstimmung",
  "Überblick",
  "Sprache wählen",
  "Abstimmung erstellen und teilen",
  "Organisator und Admin-Link",
  "Mitmachen: Vorschläge, Stimmen, Argumente",
  "Abstimmung beenden",
  "Ergebnis-Mail",
  "Automatisch aktualisieren",
  "KI-Zusammenfassung",
  "Eigener OpenAI-Schlüssel",
  "Hilfe fragen",
  "Eigene Überschrift und Logo",
  "Hintergrundbild",
  "Moderation: löschen, sperren, teilen",
  "Wortfilter",
  "Schutz vor Missbrauch",
  "Datenschutz und Löschfristen",
];

const FORBIDDEN: RegExp[] = [
  /[A-Z][A-Z0-9]*_[A-Z0-9_]+/,
  /poll_/,
  /polls\./,
  /private\./,
  /public\./,
  /\.tsx?\b/,
  /\.sql\b/,
  /\/api\//,
  /\/betreiber/,
  /pg_cron/,
  /pg_net/,
  /x-app-db-key/,
  /supabase/i,
  /vercel/i,
  /n8n/i,
  /sk-/,
  /npm /,
  /npx /,
  /\.env/,
];

describe("Produkthandbuch (content/hilfe/produkthandbuch.md)", () => {
  it("hat genau eine #-Ueberschrift", () => {
    expect(markdown.split(/\r?\n/).filter((line) => /^# /.test(line))).toHaveLength(1);
  });

  it("hat Einleitung + 17 Abschnitte in dieser Reihenfolge, jeder <= 3000 Zeichen", () => {
    expect(sections.map((s) => s.heading)).toEqual(HEADINGS);
    for (const section of sections) {
      expect(section.text.length).toBeLessThanOrEqual(3000);
    }
  });

  it.each(FORBIDDEN.map((pattern) => [pattern]))("enthaelt keine Interna: %s", (pattern) => {
    expect(markdown).not.toMatch(pattern);
  });
});
