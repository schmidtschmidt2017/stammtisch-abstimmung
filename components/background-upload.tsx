"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { MAX_BACKGROUND_BYTES, MAX_BACKGROUND_EDGE } from "@/lib/background";
import { RATE_LIMIT_MESSAGES } from "@/lib/limits";

const MESSAGES: Record<string, string> = {
  NOT_AN_IMAGE: "Bitte wähle ein Bild (JPG, PNG oder WebP).",
  TOO_LARGE: "Das Bild ist auch verkleinert noch zu groß. Bitte ein anderes wählen.",
  EMPTY: "Bitte wähle ein Bild.",
  FORBIDDEN: "Nur der Organisator kann das Hintergrundbild ändern.",
  RATE_LIMITED: RATE_LIMIT_MESSAGES.write,
  UNKNOWN: "Hochladen fehlgeschlagen. Bitte versuche es erneut.",
};

/** Verkleinert im Browser auf hoechstens 1920 px und speichert als JPG <= 1 MB. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_BACKGROUND_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.82, 0.7, 0.55, 0.4]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (blob && blob.size <= MAX_BACKGROUND_BYTES) {
      return blob;
    }
  }
  throw new Error("TOO_LARGE");
}

/** 011: Hintergrundbild hochladen/entfernen (nur Organisator-Bereich). */
export function BackgroundUpload({ pollToken, hasBackground }: { pollToken: string; hasBackground: boolean }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const endpoint = `/poll/${pollToken}/hintergrund`;

  async function upload(file: File) {
    setBusy(true);
    setMessage(null);
    try {
      let blob: Blob;
      try {
        blob = await shrink(file);
      } catch (error) {
        setMessage({ text: MESSAGES[(error as Error).message === "TOO_LARGE" ? "TOO_LARGE" : "NOT_AN_IMAGE"], error: true });
        return;
      }
      const form = new FormData();
      form.append("image", blob, "hintergrund.jpg");
      const response = await fetch(endpoint, { method: "POST", body: form });
      if (!response.ok) {
        const { error } = await response.json().catch(() => ({ error: "UNKNOWN" }));
        setMessage({ text: MESSAGES[error] ?? MESSAGES.UNKNOWN, error: true });
        return;
      }
      setMessage({ text: "Hintergrundbild gespeichert.", error: false });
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
      setMessage({ text: "Hintergrundbild entfernt.", error: false });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 border-t border-rule pt-3">
      <h2 className="text-sm font-bold text-ink">Hintergrundbild (optional)</h2>
      <p className="mt-1 text-xs text-inkmute">
        Ersetzt den Hintergrund dieser Abstimmung für alle Teilnehmer. Wähle nur Bilder, an denen du
        die Rechte hast und die für alle passen.
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          aria-label="Hintergrundbild auswählen"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void upload(file);
          }}
        />
        <Button type="button" disabled={busy} onClick={() => inputRef.current?.click()}>
          {busy ? "Wird hochgeladen…" : hasBackground ? "Anderes Bild wählen" : "Bild hochladen"}
        </Button>
        {hasBackground && (
          <Button type="button" variant="outline" disabled={busy} onClick={() => void remove()}>
            Bild entfernen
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
