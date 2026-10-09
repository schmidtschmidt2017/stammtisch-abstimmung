import { readFileSync } from "node:fs";
import { join } from "node:path";

/*
 * 014/FR-022: Jede exportierte async-Funktion einer "use server"-Datei ist ein
 * oeffentlicher Endpunkt. Die KI-Dateien duerfen darum nur ihre eine Action
 * exportieren - Entschluesseln und OpenAI-Aufrufe stehen in lib/.
 */
const exportedValues = (file: string) => {
  const source = readFileSync(join(process.cwd(), file), "utf8");
  expect(source.startsWith('"use server";')).toBe(true);
  return [...source.matchAll(/^export\s+(?:async\s+)?(?:function|const|let|var|class)\s+(\w+)/gm)].map((m) => m[1]);
};

describe("Server-Action-Dateien der KI-Zusammenfassung (014/FR-022)", () => {
  it("ai-summary-actions.ts exportiert nur requestAiSummaryAction", () => {
    expect(exportedValues("app/poll/[token]/ai-summary-actions.ts")).toEqual(["requestAiSummaryAction"]);
  });
  it("ai-key-actions.ts exportiert nur setAiKeyAction", () => {
    expect(exportedValues("app/poll/[token]/ai-key-actions.ts")).toEqual(["setAiKeyAction"]);
  });
  it("help-actions.ts exportiert nur askHelpAction (015)", () => {
    expect(exportedValues("app/poll/[token]/help-actions.ts")).toEqual(["askHelpAction"]);
  });
  it("askHelpAction bekommt keinen vorherigen Zustand - alte Fragen und Antworten bleiben im Browser (015/FR-031)", () => {
    const source = readFileSync(join(process.cwd(), "app/poll/[token]/help-actions.ts"), "utf8");
    expect(source).toMatch(/export async function askHelpAction\(pollToken: string, formData: FormData\)/);
  });
  it("die Speicher- und OpenAI-Module sind server-only", () => {
    for (const file of ["lib/ai-key-store.ts", "lib/openai-summary.ts", "lib/help/store.ts"]) {
      expect(readFileSync(join(process.cwd(), file), "utf8").startsWith('import "server-only";')).toBe(true);
    }
  });
});
