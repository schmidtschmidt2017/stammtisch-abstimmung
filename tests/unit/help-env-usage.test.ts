import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/*
 * 015/FR-030: Betreiber-Key und Index-Schluessel gibt es nur lokal in den
 * Skripten - nie im App-Code, der in Production laeuft.
 */

const SECRETS = ["HELP_OPENAI_API_KEY", "HELP_INDEX_KEY"];

function files(dir: string): string[] {
  return readdirSync(join(process.cwd(), dir)).flatMap((name) => {
    const path = `${dir}/${name}`;
    return statSync(join(process.cwd(), path)).isDirectory() ? files(path) : /\.(ts|tsx|js|mjs)$/.test(name) ? [path] : [];
  });
}

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");

describe("HELP_* nur in scripts/ (FR-030)", () => {
  it.each(SECRETS)("%s wird von scripts/ genutzt", (name) => {
    expect(files("scripts").some((path) => read(path).includes(name))).toBe(true);
  });

  it.each(SECRETS)("%s kommt in app/, lib/, components/ nicht vor", (name) => {
    const hits = ["app", "lib", "components"].flatMap(files).filter((path) => read(path).includes(name));
    expect(hits).toEqual([]);
  });
});
