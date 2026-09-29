"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { whatsappUrl } from "@/lib/summary";

/**
 * 009/US2: Ergebnis bzw. Zwischenstand teilen - nur im Organisator-Bereich
 * (FR-002).
 */
export function ShareSummary({ text, ended }: { text: string; ended: boolean }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Zwischenablage evtl. nicht verfuegbar
    }
  }

  return (
    <div className="mt-4 border-t border-rule pt-3">
      <h2 className="text-sm font-bold text-ink">{ended ? "Ergebnis teilen" : "Zwischenstand teilen"}</h2>
      <p className="mt-1 text-xs text-inkmute">
        Alle Vorschläge mit ihren Stimmen und dem Link – zum Einfügen in die Gruppe.
      </p>
      <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded bg-soft p-2 text-xs text-ink ring-1 ring-rule">
        {text}
      </pre>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => void copy()}>
          {copied ? "Kopiert!" : "Text kopieren"}
        </Button>
        <a
          href={whatsappUrl(text)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center rounded-md bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:bg-accent-strong"
        >
          Per WhatsApp teilen
        </a>
      </div>
    </div>
  );
}
