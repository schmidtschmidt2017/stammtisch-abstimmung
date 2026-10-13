import { createHash } from "node:crypto";

import { chunkDocument, contentHash, diffAgainstIndex, HELP_CHUNK_MAX_CHARS, slugify } from "@/lib/help/chunking";
import { HELP_DOCUMENTS } from "@/lib/help/documents";
import { HELP_EMBEDDING_MODEL } from "@/lib/help/openai";

/*
 * 015/US3: Abschnitte -> Chunks mit stabilen IDs und Fingerabdruck
 * (specs/015-rag-hilfe-chat/data-model.md 3, FR-004 bis FR-007).
 */

const [handbuch, datenschutz] = HELP_DOCUMENTS;
const ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

describe("slugify", () => {
  it.each([
    ["8. Speicherdauer", "8-speicherdauer"],
    ["Mitmachen: Vorschläge, Stimmen, Argumente", "mitmachen-vorschlaege-stimmen-argumente"],
    ["Eigener OpenAI-Schlüssel", "eigener-openai-schluessel"],
    ["Größe & Maß", "groesse-mass"],
    ["7. Empfänger und Übermittlung in Drittländer", "7-empfaenger-und-uebermittlung-in-drittlaender"],
  ])("%s -> %s", (heading, slug) => {
    expect(slugify(heading)).toBe(slug);
  });

  it("hoechstens 80 Zeichen, an '-' gekuerzt", () => {
    const slug = slugify("6. Benachrichtigung an den Betreiber, KI-Zusammenfassung und Hilfe ".repeat(3));
    expect(slug.length).toBeLessThanOrEqual(80);
    expect(slug).toMatch(ID_PATTERN);
    expect(slugify("6. Benachrichtigung an den Betreiber, KI-Zusammenfassung und Hilfe")).toBe(
      "6-benachrichtigung-an-den-betreiber-ki-zusammenfassung-und-hilfe",
    );
  });
});

describe("chunkDocument", () => {
  it("ein Chunk je Abschnitt mit Ueberschrift im Text, laufendem Index und Hash", () => {
    const chunks = chunkDocument(datenschutz, [
      { heading: "1. Verantwortlicher", text: "Max" },
      { heading: "8. Speicherdauer", text: "6 Monate." },
    ]);
    expect(chunks.map((c) => [c.id, c.chunkIndex])).toEqual([
      ["datenschutz-1-verantwortlicher", 0],
      ["datenschutz-8-speicherdauer", 1],
    ]);
    expect(chunks[1]).toMatchObject({
      doc: "datenschutz",
      docTitle: "Datenschutzerklärung",
      source: "app/(standard)/datenschutz/page.tsx",
      heading: "8. Speicherdauer",
      content: "Datenschutzerklärung – 8. Speicherdauer\n\n6 Monate.",
    });
    // Fingerabdruck = Modell + Inhalt + Position + Quelle (Code-Review T056).
    expect(chunks[1].contentHash).toBe(
      createHash("sha256")
        .update(`${HELP_EMBEDDING_MODEL}\n${chunks[1].content}\n1\napp/(standard)/datenschutz/page.tsx`)
        .digest("hex"),
    );
    expect(contentHash(chunks[1].content, { chunkIndex: 1, source: chunks[1].source })).toBe(chunks[1].contentHash);
  });

  it("teilt lange Abschnitte an Absatzgrenzen in Teile <= 3000 Zeichen (-2, -3 ...)", () => {
    const paragraph = "Satz. ".repeat(150).trim(); // ~900 Zeichen
    const text = Array.from({ length: 6 }, () => paragraph).join("\n\n");
    const chunks = chunkDocument(handbuch, [{ heading: "Lang", text }]);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.map((c) => c.id)).toEqual(chunks.map((_, i) => (i === 0 ? "handbuch-lang" : `handbuch-lang-${i + 1}`)));
    for (const chunk of chunks) {
      const body = chunk.content.split("\n\n").slice(1).join("\n\n");
      expect(body.length).toBeLessThanOrEqual(HELP_CHUNK_MAX_CHARS);
      expect(chunk.content.startsWith("Produkthandbuch – Lang\n\n")).toBe(true);
    }
    expect(chunks.map((c) => c.content.split("\n\n").slice(1).join("\n\n")).join("\n\n")).toBe(text);
  });

  it("teilt einen Riesenabsatz an Satzgrenzen", () => {
    const text = "Ein ganz langer Satz ohne Absatz. ".repeat(200).trim();
    const chunks = chunkDocument(handbuch, [{ heading: "Riese", text }]);
    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(chunk.content.length).toBeLessThanOrEqual(HELP_CHUNK_MAX_CHARS + 40);
      expect(chunk.content.trimEnd().endsWith(".")).toBe(true);
    }
  });

  it("doppelte Ueberschriften bekommen -b, -c; IDs passen zum Muster", () => {
    const chunks = chunkDocument(handbuch, [
      { heading: "Teilen", text: "a" },
      { heading: "Teilen", text: "b" },
      { heading: "Teilen", text: "c" },
    ]);
    expect(chunks.map((c) => c.id)).toEqual(["handbuch-teilen", "handbuch-teilen-b", "handbuch-teilen-c"]);
    for (const chunk of chunks) {
      expect(chunk.id).toMatch(ID_PATTERN);
      expect(chunk.id.length).toBeLessThanOrEqual(100);
    }
  });

  it("ist deterministisch (FR-006)", () => {
    const sections = [{ heading: "A", text: "x" }, { heading: "B", text: "y" }];
    expect(chunkDocument(handbuch, sections)).toEqual(chunkDocument(handbuch, sections));
  });
});

describe("diffAgainstIndex (FR-009)", () => {
  it("neu / geaendert / unveraendert / entfernt", () => {
    const chunks = chunkDocument(handbuch, [
      { heading: "A", text: "gleich" },
      { heading: "B", text: "neu geschrieben" },
      { heading: "C", text: "ganz neu" },
    ]);
    const state = [
      { id: "handbuch-a", content_hash: chunks[0].contentHash },
      { id: "handbuch-b", content_hash: "0".repeat(64) },
      { id: "handbuch-alt", content_hash: "1".repeat(64) },
    ];
    const diff = diffAgainstIndex(chunks, state);
    expect(diff.added.map((c) => c.id)).toEqual(["handbuch-c"]);
    expect(diff.changed.map((c) => c.id)).toEqual(["handbuch-b"]);
    expect(diff.unchanged.map((c) => c.id)).toEqual(["handbuch-a"]);
    expect(diff.removed).toEqual(["handbuch-alt"]);
  });
});
