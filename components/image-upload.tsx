"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { MAX_BACKGROUND_BYTES, MAX_BACKGROUND_EDGE } from "@/lib/background";
import { MAX_LOGO_EDGE } from "@/lib/branding";
import { useMessages } from "@/components/i18n-provider";
import type { Messages } from "@/lib/i18n/messages";

function errorMessages(t: Messages): Record<string, string> {
  const i = t.images;
  return {
    NOT_AN_IMAGE: i.NOT_AN_IMAGE,
    TOO_LARGE: i.TOO_LARGE,
    EMPTY: i.EMPTY,
    FORBIDDEN: i.FORBIDDEN,
    NOT_FOUND: t.common.pollGone,
    RATE_LIMITED: t.rateLimit.write,
    UNKNOWN: i.UNKNOWN,
  };
}

type Kind = "hintergrund" | "logo";

const MAX_EDGE: Record<Kind, number> = { hintergrund: MAX_BACKGROUND_EDGE, logo: MAX_LOGO_EDGE };

/**
 * Verkleinert im Browser (Hintergrund: 1920 px als JPG, Logo: 512 px als
 * PNG, damit Transparenz bleibt) auf hoechstens 1 MB.
 */
async function shrink(file: File, kind: Kind): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE[kind] / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  if (kind === "logo") {
    const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (png && png.size <= MAX_BACKGROUND_BYTES) {
      return png;
    }
  }
  for (const quality of [0.82, 0.7, 0.55, 0.4]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob && blob.size <= MAX_BACKGROUND_BYTES) {
      return blob;
    }
  }
  throw new Error("TOO_LARGE");
}

/** 011/012: Hintergrundbild oder Logo hochladen/entfernen (nur Organisator-Bereich). */
export function ImageUpload({
  pollToken,
  kind,
  hasImage,
  bare = false,
}: {
  pollToken: string;
  kind: Kind;
  hasImage: boolean;
  /** 022: ohne eigene Ueberschrift, eingebettet in die Hintergrund-Auswahl. */
  bare?: boolean;
}) {
  const t = useMessages();
  const texts = t.images[kind];
  const MESSAGES = errorMessages(t);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const endpoint = `/poll/${pollToken}/${kind}`;

  async function upload(file: File) {
    setBusy(true);
    setMessage(null);
    try {
      let blob: Blob;
      try {
        blob = await shrink(file, kind);
      } catch (error) {
        setMessage({ text: MESSAGES[(error as Error).message === "TOO_LARGE" ? "TOO_LARGE" : "NOT_AN_IMAGE"], error: true });
        return;
      }
      const form = new FormData();
      form.append("image", blob, `${kind}.${blob.type === "image/png" ? "png" : "jpg"}`);
      const response = await fetch(endpoint, { method: "POST", body: form });
      if (!response.ok) {
        const { error } = await response.json().catch(() => ({ error: "UNKNOWN" }));
        setMessage({ text: MESSAGES[error] ?? MESSAGES.UNKNOWN, error: true });
        return;
      }
      setMessage({ text: texts.saved, error: false });
      router.refresh();
    } catch {
      setMessage({ text: MESSAGES.UNKNOWN, error: true });
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function remove() {
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(endpoint, { method: "DELETE" });
      if (!response.ok) {
        const { error } = await response.json().catch(() => ({ error: "UNKNOWN" }));
        setMessage({ text: MESSAGES[error] ?? MESSAGES.UNKNOWN, error: true });
        return;
      }
      setMessage({ text: texts.removed, error: false });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={bare ? "mt-3" : "mt-4 border-t border-rule pt-3"}>
      {!bare && (
        <>
          <h4 className="text-sm font-bold text-ink">{texts.heading}</h4>
          <p className="mt-1 text-xs text-inkmute">{texts.hint}</p>
        </>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-label={texts.choose}
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void upload(file);
          }}
        />
        <Button type="button" disabled={busy} onClick={() => inputRef.current?.click()}>
          {busy ? t.images.uploading : hasImage ? t.images.other : t.images.upload}
        </Button>
        {hasImage && (
          <Button type="button" variant="outline" disabled={busy} onClick={() => void remove()}>
            {texts.remove}
          </Button>
        )}
      </div>
      {message && (
        <p role={message.error ? "alert" : "status"} className={`mt-2 text-sm ${message.error ? "font-medium text-red-600" : "text-inkmute"}`}>
          {message.text}
        </p>
      )}
    </div>
  );
}
