import { diffAgainstIndex, type HelpChunk } from "@/lib/help/chunking";
import { embedTexts, HELP_EMBEDDING_MODEL } from "@/lib/help/openai";

import { buildLocalChunks, createScriptDbClient, loadScriptEnv, pad, requireEnv, uncommittedSources } from "./help-script-env";

/*
 * 015/US3: npm run hilfe:index [-- --dry-run]
 * Baut den Hilfe-Index aus Produkthandbuch und Datenschutzerklaerung auf
 * (specs/015-rag-hilfe-chat/contracts/scripts-cli.md). Nur Neues und
 * Geaendertes wird vektorisiert; geschrieben wird erst, wenn alle Embeddings
 * da sind. Exit: 0 ok, 1 Konfiguration, 2 OpenAI, 3 Datenbank.
 */

const BATCH = 10;
const EMBED_TIMEOUT_MS = 60_000;

function row(chunk: HelpChunk, embedding: number[]) {
  return {
    id: chunk.id,
    doc: chunk.doc,
    doc_title: chunk.docTitle,
    source: chunk.source,
    heading: chunk.heading,
    chunk_index: chunk.chunkIndex,
    content: chunk.content,
    content_hash: chunk.contentHash,
    embedding_model: HELP_EMBEDDING_MODEL,
    embedding,
  };
}

function dbFail(step: string, error: { code?: string } | null): never {
  const hint = error?.code === "42501" ? " – HELP_INDEX_KEY passt nicht zum Fingerabdruck in private.help_index_key" : "";
  console.error(`Datenbank-Fehler bei ${step}: ${error?.code ?? "unbekannt"}${hint}`);
  process.exit(3);
}

async function main(): Promise<void> {
  const dryRun = process.argv.includes("--dry-run");
  loadScriptEnv();

  let chunks: HelpChunk[];
  try {
    chunks = buildLocalChunks();
  } catch (error) {
    console.error(`Quellen fehlerhaft: ${(error as Error).message}`);
    process.exit(1);
  }

  console.log(`Hilfe-Index · Modell ${HELP_EMBEDDING_MODEL} · ${chunks.length} Abschnitte`);
  if (dryRun) {
    for (const chunk of chunks) {
      console.log(`  ${pad(chunk.id, 62)} ${pad(`${chunk.docTitle} › ${chunk.heading}`, 60)} ${chunk.content.length} Zeichen`);
    }
    console.log("Probelauf: nichts gelesen, nichts geschrieben.");
    return;
  }

  const { HELP_INDEX_KEY, HELP_OPENAI_API_KEY } = requireEnv(["HELP_INDEX_KEY", "HELP_OPENAI_API_KEY"]);
  const dirty = uncommittedSources();
  if (dirty.length) {
    console.warn("Achtung: uncommittete Änderungen an den Quellen – der Index ist auch der von Production:");
    for (const line of dirty) console.warn(`  ${line}`);
  }

  const db = createScriptDbClient({ "x-help-index-key": HELP_INDEX_KEY });
  const { data: state, error: stateError } = await db.rpc("help_index_state");
  if (stateError) dbFail("help_index_state", stateError);
  const diff = diffAgainstIndex(chunks, (state ?? []) as { id: string; content_hash: string }[]);

  const toEmbed = [...diff.added, ...diff.changed];
  let embeddings: number[][] = [];
  if (toEmbed.length) {
    const result = await embedTexts(HELP_OPENAI_API_KEY, toEmbed.map((chunk) => chunk.content), EMBED_TIMEOUT_MS);
    if (!result.ok) {
      const f = result.failure;
      console.error(
        `OpenAI-Fehler beim Vektorisieren: ${f.kind}${f.kind === "http" ? ` ${f.status} ${f.code ?? ""}` : ""}` +
          `${result.requestIds.length ? ` (x-request-id ${result.requestIds.join(", ")})` : ""} – Index unverändert.`,
      );
      process.exit(2);
    }
    embeddings = result.vectors;
  }

  const rows = toEmbed.map((chunk, i) => row(chunk, embeddings[i]));
  for (let i = 0; i < rows.length; i += BATCH) {
    const { error } = await db.rpc("sync_help_chunks", { p_rows: rows.slice(i, i + BATCH), p_keep_ids: null });
    if (error) dbFail(`sync_help_chunks (Paket ${i / BATCH + 1})`, error);
  }
  if (diff.removed.length) {
    const { error } = await db.rpc("sync_help_chunks", { p_rows: [], p_keep_ids: chunks.map((chunk) => chunk.id) });
    if (error) dbFail("sync_help_chunks (Aufräumen)", error);
  }

  const status = new Map<string, string>([
    ...diff.added.map((c) => [c.id, "neu"] as const),
    ...diff.changed.map((c) => [c.id, "geändert"] as const),
    ...diff.unchanged.map((c) => [c.id, "unverändert"] as const),
  ]);
  for (const chunk of chunks) {
    console.log(`  ${pad(status.get(chunk.id) ?? "", 12)} ${pad(chunk.id, 62)} ${chunk.docTitle} › ${chunk.heading}`);
  }
  for (const id of diff.removed) console.log(`  ${pad("entfernt", 12)} ${id}`);
  const tokens = Math.round(toEmbed.reduce((sum, chunk) => sum + chunk.content.length, 0) / 4);
  console.log(
    `Ergebnis: ${diff.added.length} neu · ${diff.changed.length} geändert · ${diff.removed.length} entfernt · ` +
      `${diff.unchanged.length} unverändert · ${toEmbed.length} Embeddings (≈ ${tokens} Tokens)`,
  );
}

main().catch((error: unknown) => {
  console.error(`Abbruch: ${(error as Error)?.name ?? "Fehler"}`);
  process.exit(1);
});
