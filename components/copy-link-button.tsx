"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * US-A3: Zeigt den kopierbaren Teilnahme-Link der Abstimmung an.
 */
export function CopyLinkButton({ pollToken }: { pollToken: string }) {
  const [url] = useState(() =>
    typeof window !== "undefined"
      ? `${window.location.origin}/poll/${pollToken}`
      : `/poll/${pollToken}`,
  );
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard-API evtl. nicht verfuegbar (z.B. unsicherer Kontext)
    }
  }

  return (
    <div className="mt-3 flex gap-2">
      <Input readOnly value={url} aria-label="Teilnahme-Link" />
      <Button type="button" variant="outline" onClick={handleCopy} className="shrink-0">
        {copied ? "Kopiert!" : "Link kopieren"}
      </Button>
    </div>
  );
}
