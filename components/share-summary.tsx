"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { useMessages } from "@/components/i18n-provider";
import { whatsappUrl } from "@/lib/summary";

/**
 * 009/US2: Ergebnis bzw. Zwischenstand teilen - nur im Organisator-Bereich
 * (FR-002).
 */
export function ShareSummary({ text, ended }: { text: string; ended: boolean }) {
  const [copied, setCopied] = useState(false);
  const t = useMessages();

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
      <h2 className="text-sm font-bold text-ink">{ended ? t.share.result : t.share.interim}</h2>
      <p className="mt-1 text-xs text-inkmute">
        {t.share.hint}
      </p>
      <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded bg-soft p-2 text-xs text-ink ring-1 ring-rule">
        {text}
      </pre>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => void copy()}>
          {copied ? t.common.copied : t.share.copyText}
        </Button>
        <a
          href={whatsappUrl(text)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center rounded-md bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:bg-accent-strong"
        >
          {t.share.whatsapp}
        </a>
      </div>
    </div>
  );
}
