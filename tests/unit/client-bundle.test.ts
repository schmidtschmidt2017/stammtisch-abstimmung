import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/*
 * 014 (Review): Client-Komponenten duerfen kein node:crypto in den Browser
 * ziehen. Prueft die Kette components/ai-key-form.tsx -> lib/* rekursiv auf
 * Laufzeit-Importe von node:crypto oder den Krypto-/Server-Modulen.
 */
const FORBIDDEN = [
  /from "node:crypto"/,
  /from "@\/lib\/ai-key-crypto"/,
  /from "@\/lib\/ai-key-store"/,
  /from "@\/lib\/openai-summary"/,
  // 015: OpenAI-Bausteine und Hilfe-Module (ausser den Texten) gehoeren nicht in den Browser.
  /from "@\/lib\/openai-core"/,
  /from "@\/lib\/help\/(?!messages")/,
];

function runtimeImports(file: string): string[] {
  const source = readFileSync(join(process.cwd(), file), "utf8");
  return [...source.matchAll(/^import\s+(?!type\b)[^;]*?from\s+"(@\/lib\/[^"]+)";/gm)].map((m) => m[1]);
}

/** Modulpfad -> Datei (.ts, .tsx oder Ordner mit index.ts), wie der Bundler. */
function resolveModule(path: string): string {
  const candidates = [`${path}.ts`, `${path}.tsx`, `${path}/index.ts`];
  return candidates.find((candidate) => existsSync(join(process.cwd(), candidate))) ?? candidates[0];
}

function scan(file: string, seen = new Set<string>()): string[] {
  if (seen.has(file)) return [];
  seen.add(file);
  const source = readFileSync(join(process.cwd(), file), "utf8");
  const problems = FORBIDDEN.filter((pattern) =>
    source.split("\n").some((line) => pattern.test(line) && !/^import\s+type\b/.test(line.trim())),
  ).map((pattern) => `${file}: ${pattern}`);
  for (const target of runtimeImports(file)) {
    problems.push(...scan(resolveModule(target.replace("@/", "")), seen));
  }
  return problems;
}

describe("Client-Bundle ohne node:crypto (014)", () => {
  it("components/help-box.tsx zieht nur die Texte der Hilfe (015)", () => {
    expect(scan("components/help-box.tsx")).toEqual([]);
  });
  it("components/ai-key-form.tsx zieht keine Krypto- oder Servermodule", () => {
    expect(scan("components/ai-key-form.tsx")).toEqual([]);
  });
});
