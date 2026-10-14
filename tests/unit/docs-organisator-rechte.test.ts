import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/*
 * Die Architektur-Seite docs/organisator-rechte.md verweist mit `datei#funktion`
 * auf den Code. Wird etwas umbenannt oder verschoben, faellt dieser Test -
 * dann die Seite mit anpassen.
 */

const root = process.cwd();
const doc = readFileSync(join(root, "docs/organisator-rechte.md"), "utf8");
const refs = [...doc.matchAll(/`([\w.()[\]/-]+\.(?:ts|tsx|sql|md))(?:#(\w+))?`/g)].map(([, file, symbol]) => ({ file, symbol }));

describe("docs/organisator-rechte.md", () => {
  it("verweist auf mindestens 20 Stellen im Code", () => {
    expect(refs.length).toBeGreaterThanOrEqual(20);
  });

  it.each(refs.map((ref) => [`${ref.file}${ref.symbol ? `#${ref.symbol}` : ""}`, ref] as const))("%s gibt es noch", (_label, { file, symbol }) => {
    const path = join(root, file);
    expect(existsSync(path)).toBe(true);
    if (symbol) expect(readFileSync(path, "utf8")).toMatch(new RegExp(`\\b${symbol}\\b`));
  });
});
