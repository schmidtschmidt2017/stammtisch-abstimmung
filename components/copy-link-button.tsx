"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMessages } from "@/components/i18n-provider";

/**
 * US-A3: Zeigt einen kopierbaren Link an - standardmaessig den
 * Teilnahme-Link der Abstimmung, fuer den Organisator auch den Admin-Link
 * (004/FR-007).
 */
export function CopyLinkButton({
  pollToken,
  path = `/poll/${pollToken}`,
  label,
}: {
  pollToken: string;
  path?: string;
  label?: string;
}) {
  const t = useMessages();
  const name = label ?? t.poll.participationLink;
  const [url] = useState(() =>
    typeof window !== "undefined" ? `${window.location.origin}${path}` : path,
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
    <div className="mt-3 flex flex-wrap gap-2">
      <Input readOnly value={url} aria-label={name} className="min-w-0 flex-1 basis-40" />
      <Button
        type="button"
        variant="outline"
        onClick={handleCopy}
        // Beim Organisator stehen zwei solche Knoepfe untereinander.
        aria-label={t.poll.copyLabel(name)}
        className="shrink-0"
      >
        {copied ? t.common.copied : t.poll.copyLink}
      </Button>
    </div>
  );
}
