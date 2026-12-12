import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { loadEnvConfig } from "@next/env";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { PrivacyPolicyDe } from "@/components/legal/privacy-de";
import { buildHelpChunks, type HelpChunk } from "@/lib/help/chunking";

/*
 * 015: Gemeinsame Helfer der lokalen Befehle hilfe:index und hilfe:pruefen
 * (specs/015-rag-hilfe-chat/contracts/scripts-cli.md). Laeuft nur beim
 * Betreiber - nie in Vercel. Gibt nie Werte von Umgebungsvariablen aus.
 */

export const ROOT = process.cwd();

/** .env.local usw. wie die App laden (@next/env). */
export function loadScriptEnv(): void {
  loadEnvConfig(ROOT, true, { info: () => {}, error: console.error });
}

/** Fehlende Variablen: klare Meldung und Exit-Code. */
export function requireEnv(names: string[], exitCode = 1): Record<string, string> {
  const missing = names.filter((name) => !process.env[name]?.trim());
  if (missing.length) {
    console.error(`Fehlt in .env.local: ${missing.join(", ")} (siehe specs/015-rag-hilfe-chat/quickstart.md)`);
    process.exit(exitCode);
  }
  return Object.fromEntries(names.map((name) => [name, process.env[name]!.trim()]));
}

/** Supabase mit Anon-Key und Kopfeintraegen (x-app-db-key / x-help-index-key). */
export function createScriptDbClient(headers: Record<string, string>, configExitCode = 1): SupabaseClient {
  const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY } = requireEnv(
    ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"],
    configExitCode,
  );
  return createClient(NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    global: { headers },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Die echte (deutsche, verbindliche) Datenschutzerklaerung als HTML (FR-003: keine zweite Fassung). */
export function renderPrivacyHtml(): string {
  return renderToStaticMarkup(createElement(PrivacyPolicyDe));
}

export function buildLocalChunks(): HelpChunk[] {
  return buildHelpChunks({
    handbookMarkdown: readFileSync(join(ROOT, "content/hilfe/produkthandbuch.md"), "utf8"),
    privacyHtml: renderPrivacyHtml(),
  });
}

/** Uncommittete Aenderungen an den Quellen? (der Index ist auch der von Production) */
export function uncommittedSources(): string[] {
  try {
    const out = execFileSync("git", ["status", "--porcelain", "--", "content/hilfe", "components/legal/privacy-de.tsx", "components/legal/parts.tsx", "lib/legal.ts"], {
      cwd: ROOT,
      encoding: "utf8",
    });
    return out.split("\n").filter(Boolean);
  } catch {
    return [];
  }
}

export const pad = (text: string, width: number) => (text.length >= width ? `${text.slice(0, width - 1)}…` : text.padEnd(width));
