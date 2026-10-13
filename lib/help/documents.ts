/*
 * 015: Die beiden Quellen der Hilfe und ihre Zerlegung in Abschnitte
 * (specs/015-rag-hilfe-chat/data-model.md 1-2). Rein, ohne Next-Importe -
 * genutzt vom Aufbau-Befehl (scripts/hilfe-index.ts) und den Tests.
 */

export type HelpDocId = "handbuch" | "datenschutz";

export interface HelpDocument {
  id: HelpDocId;
  title: string;
  source: string;
  /** Oeffentliche Seite fuer die Quellenzeile, null = keine. */
  link: string | null;
}

export const HELP_DOCUMENTS: readonly HelpDocument[] = [
  { id: "handbuch", title: "Produkthandbuch", source: "content/hilfe/produkthandbuch.md", link: null },
  { id: "datenschutz", title: "Datenschutzerklärung", source: "app/(standard)/datenschutz/page.tsx", link: "/datenschutz" },
];

export interface HelpSection {
  heading: string;
  text: string;
}

/** Zeilen trimmen, Leerraum zusammenfassen, hoechstens eine Leerzeile am Stueck. */
function tidy(text: string): string {
  return text
    .split("\n")
    .map((line) => line.replace(/[ \t ]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Handbuch: ## = Abschnitt, ### = Unterabschnitt mit Pfad "Ober › Unter". */
export function parseMarkdownSections(markdown: string): HelpSection[] {
  const sections: HelpSection[] = [];
  let top: string | null = null;
  let current: { heading: string; lines: string[] } | null = null;
  const flush = () => {
    if (!current) return;
    const text = tidy(current.lines.join("\n"));
    if (text) sections.push({ heading: current.heading, text });
  };

  for (const raw of markdown.replace(/\r\n?/g, "\n").split("\n")) {
    const h1 = raw.match(/^#\s+(.+?)\s*$/);
    const h2 = raw.match(/^##\s+(.+?)\s*$/);
    const h3 = raw.match(/^###\s+(.+?)\s*$/);
    // Einleitung vor dem ersten ## kommt unter die Hauptueberschrift (Code-Review T056).
    if (h1 && !top) {
      flush();
      current = { heading: h1[1], lines: [] };
    } else if (h3 && top) {
      flush();
      current = { heading: `${top} › ${h3[1]}`, lines: [] };
    } else if (h2 && !raw.startsWith("###")) {
      flush();
      top = h2[1];
      current = { heading: top, lines: [] };
    } else if (current && !/^#\s/.test(raw)) {
      current.lines.push(raw.replace(/\*\*|__|`/g, "").replace(/^\s*\*\s+/, "- "));
    }
  }
  flush();
  return sections;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === "#") {
      const value = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      // Ausserhalb von Unicode wuerde String.fromCodePoint werfen - dann als Text stehen lassen.
      return Number.isInteger(value) && value >= 0 && value <= 0x10ffff ? String.fromCodePoint(value) : match;
    }
    return ENTITIES[code.toLowerCase()] ?? match;
  });
}

function htmlToText(html: string): string {
  const text = html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<li\b[^>]*>/gi, "- ")
    .replace(/<\/(li|dt|dd)>/gi, "\n")
    .replace(/<\/(p|ul|ol|dl|address|div|h[1-6])>/gi, "\n\n")
    .replace(/<[^>]+>/g, "");
  return tidy(decodeEntities(text));
}

/** Datenschutz-Seite (gerendertes HTML): je <section> ein Abschnitt, <h2> als Ueberschrift. */
export function htmlToSections(html: string): HelpSection[] {
  const sections: HelpSection[] = [];
  for (const match of html.matchAll(/<section\b[^>]*>([\s\S]*?)<\/section>/gi)) {
    const inner = match[1];
    const heading = htmlToText(inner.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i)?.[1] ?? "");
    const text = htmlToText(inner.replace(/<h2\b[^>]*>[\s\S]*?<\/h2>/i, ""));
    if (heading && text) sections.push({ heading, text });
  }
  return sections;
}
