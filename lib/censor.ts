/**
 * Wortfilter (specs/008-wortfilter). Rein: ersetzt Filterwoerter durch
 * gleich viele Sternchen - Gross-/Kleinschreibung egal, auch in Wortteilen,
 * ss/ss sowie ae/oe/ue gleichwertig (FR-001/FR-002).
 */

export const MIN_WORD_LENGTH = 2;
export const MAX_WORD_LENGTH = 40;
export const MAX_POLL_WORDS = 50;

/** Vergleichsform fuer Dubletten: klein, ss/ae/oe/ue, einfache Leerzeichen. */
export function normalizeWord(word: string): string {
  return word
    .trim()
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/\s+/g, " ");
}

export type WordValidationError = "WORD_TOO_SHORT" | "WORD_TOO_LONG";

export function validateWord(word: string): WordValidationError | null {
  const length = [...word.trim()].length;
  if (length < MIN_WORD_LENGTH) return "WORD_TOO_SHORT";
  if (length > MAX_WORD_LENGTH) return "WORD_TOO_LONG";
  return null;
}

const VARIANTS: Record<string, string> = {
  ss: "(?:ss|ß)",
  ae: "(?:ae|ä)",
  oe: "(?:oe|ö)",
  ue: "(?:ue|ü)",
};

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Muster fuer ein Wort, das alle Schreibweisen aus FR-002 trifft. */
function wordPattern(word: string): string {
  const normalized = normalizeWord(word);
  let pattern = "";
  for (let i = 0; i < normalized.length; ) {
    const pair = normalized.slice(i, i + 2);
    if (VARIANTS[pair]) {
      pattern += VARIANTS[pair];
      i += 2;
    } else if (normalized[i] === " ") {
      pattern += "\\s+";
      i += 1;
    } else {
      pattern += escapeRegExp(normalized[i]);
      i += 1;
    }
  }
  return pattern;
}

/**
 * Baut aus der Wortliste eine Filterfunktion. Laengere Woerter zuerst, damit
 * bei Ueberlappung ("fuck"/"fucking") der laengere Treffer gewinnt.
 */
export function createCensor(words: readonly string[]): (text: string) => string {
  const unique = [...new Set(words.map(normalizeWord).filter((word) => word.length >= MIN_WORD_LENGTH))];
  if (unique.length === 0) {
    return (text) => text;
  }
  unique.sort((a, b) => b.length - a.length);
  const regex = new RegExp(unique.map(wordPattern).join("|"), "giu");
  return (text) => text.replace(regex, (match) => "*".repeat([...match].length));
}
