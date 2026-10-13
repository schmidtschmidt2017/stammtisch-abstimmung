import { createHash } from "node:crypto";

import { HELP_DOCUMENTS, htmlToSections, parseMarkdownSections, type HelpDocId, type HelpDocument, type HelpSection } from "@/lib/help/documents";
import { HELP_EMBEDDING_MODEL } from "@/lib/help/openai";

/*
 * 015: Abschnitte -> Chunks mit stabilen IDs und Fingerabdruck
 * (specs/015-rag-hilfe-chat/data-model.md 3). Deterministisch (FR-006).
 */

export const HELP_CHUNK_MAX_CHARS = 3000;
const SLUG_MAX = 80;

export interface HelpChunk {
  id: string;
  doc: HelpDocId;
  docTitle: string;
  source: string;
  heading: string;
  chunkIndex: number;
  content: string;
  contentHash: string;
}

export function slugify(heading: string): string {
  const slug = heading
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (slug.length <= SLUG_MAX) return slug;
  const cut = slug.slice(0, SLUG_MAX);
  const lastDash = cut.lastIndexOf("-");
  return (lastDash > 0 ? cut.slice(0, lastDash) : cut).replace(/-+$/g, "");
}

/** sha256(Modell + "\n" + Inhalt): gleicher Text = kein neues Embedding (FR-009). */
export function contentHash(content: string, meta?: { chunkIndex: number; source: string }): string {
  // Position und Quelle gehoeren dazu, sonst blieben verschobene Abschnitte mit
  // alter chunk_index im Index stehen (Code-Review T056).
  const position = meta ? `\n${meta.chunkIndex}\n${meta.source}` : "";
  return createHash("sha256").update(`${HELP_EMBEDDING_MODEL}\n${content}${position}`, "utf8").digest("hex");
}

/** Greedy packen: Teile so gross wie moeglich, aber <= max. */
function pack(pieces: string[], separator: string, max: number): string[] {
  const parts: string[] = [];
  let current = "";
  for (const piece of pieces) {
    const candidate = current ? `${current}${separator}${piece}` : piece;
    if (candidate.length <= max || !current) {
      current = candidate;
    } else {
      parts.push(current);
      current = piece;
    }
  }
  if (current) parts.push(current);
  return parts;
}

/** Lange Texte an Absatz-, notfalls an Satzgrenzen teilen. */
function splitText(text: string, max = HELP_CHUNK_MAX_CHARS): string[] {
  if (text.length <= max) return [text];
  const paragraphs = text.split(/\n\n+/).flatMap((paragraph) => {
    if (paragraph.length <= max) return [paragraph];
    const sentences = paragraph.split(/(?<=[.!?])\s+/);
    return pack(sentences, " ", max).flatMap((part) =>
      part.length <= max ? [part] : Array.from({ length: Math.ceil(part.length / max) }, (_, i) => part.slice(i * max, (i + 1) * max)),
    );
  });
  return pack(paragraphs, "\n\n", max);
}

export function chunkDocument(doc: HelpDocument, sections: HelpSection[]): HelpChunk[] {
  const chunks: HelpChunk[] = [];
  const seen = new Map<string, number>();
  for (const section of sections) {
    const slug = slugify(section.heading) || "abschnitt";
    const count = seen.get(slug) ?? 0;
    seen.set(slug, count + 1);
    const base = `${doc.id}-${slug}${count === 0 ? "" : `-${String.fromCharCode(97 + count)}`}`;
    splitText(section.text).forEach((part, i) => {
      const content = `${doc.title} – ${section.heading}\n\n${part}`;
      chunks.push({
        id: i === 0 ? base : `${base}-${i + 1}`,
        doc: doc.id,
        docTitle: doc.title,
        source: doc.source,
        heading: section.heading,
        chunkIndex: chunks.length,
        content,
        contentHash: contentHash(content, { chunkIndex: chunks.length, source: doc.source }),
      });
    });
  }
  return chunks;
}

export interface IndexDiff {
  added: HelpChunk[];
  changed: HelpChunk[];
  unchanged: HelpChunk[];
  removed: string[];
}

/** Vergleich mit help_index_state(): was muss neu vektorisiert, was entfernt werden? */
export function diffAgainstIndex(chunks: HelpChunk[], state: { id: string; content_hash: string }[]): IndexDiff {
  const remote = new Map(state.map((row) => [row.id, row.content_hash]));
  const local = new Set(chunks.map((chunk) => chunk.id));
  const diff: IndexDiff = { added: [], changed: [], unchanged: [], removed: [] };
  for (const chunk of chunks) {
    const hash = remote.get(chunk.id);
    if (hash === undefined) diff.added.push(chunk);
    else if (hash !== chunk.contentHash) diff.changed.push(chunk);
    else diff.unchanged.push(chunk);
  }
  diff.removed = state.map((row) => row.id).filter((id) => !local.has(id));
  return diff;
}

/** Alle Chunks beider Dokumente; wirft bei leerem Dokument oder doppelter ID. */
export function buildHelpChunks(sources: { handbookMarkdown: string; privacyHtml: string }): HelpChunk[] {
  const [handbuch, datenschutz] = HELP_DOCUMENTS;
  const chunks = [
    ...chunkDocument(handbuch, parseMarkdownSections(sources.handbookMarkdown)),
    ...chunkDocument(datenschutz, htmlToSections(sources.privacyHtml)),
  ];
  for (const doc of HELP_DOCUMENTS) {
    if (!chunks.some((chunk) => chunk.doc === doc.id)) throw new Error(`${doc.title}: keine Abschnitte gefunden`);
  }
  const ids = new Set<string>();
  for (const chunk of chunks) {
    if (ids.has(chunk.id)) throw new Error(`Doppelte Abschnitts-ID: ${chunk.id}`);
    ids.add(chunk.id);
  }
  return chunks;
}
