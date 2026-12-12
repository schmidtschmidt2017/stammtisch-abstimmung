"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { setBackgroundPresetAction, type SetBackgroundPresetState } from "@/app/poll/[token]/actions";
import { useMessages } from "@/components/i18n-provider";
import { ImageUpload } from "@/components/image-upload";
import { BACKGROUND_PRESETS, presetImageUrl, type BackgroundChoice } from "@/lib/background-presets";
import type { Messages } from "@/lib/i18n/messages";

function errorText(t: Messages, error: NonNullable<SetBackgroundPresetState["error"]>): string {
  switch (error) {
    case "FORBIDDEN":
      return t.images.FORBIDDEN;
    case "NOT_FOUND":
      return t.common.pollGone;
    case "RATE_LIMITED":
      return t.rateLimit.write;
    default:
      return t.common.saveFailed;
  }
}

/**
 * 022: Hintergrund dieser Abstimmung waehlen - keiner, eines der 4 Motive
 * oder ein eigenes Bild (Hochladen darunter). Nur im Organisator-Bereich.
 */
export function BackgroundPicker({
  pollToken,
  choice,
  hasUpload,
}: {
  pollToken: string;
  choice: BackgroundChoice;
  hasUpload: boolean;
}) {
  const t = useMessages();
  const texts = t.images.hintergrund;
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);

  function select(next: "none" | (typeof BACKGROUND_PRESETS)[number]) {
    if (next === choice) return;
    setMessage(null);
    startTransition(async () => {
      const result = await setBackgroundPresetAction(pollToken, next);
      if (result.error) {
        setMessage({ text: errorText(t, result.error), error: true });
        return;
      }
      setMessage({ text: next === "none" ? texts.removed : texts.saved, error: false });
      router.refresh();
    });
  }

  const tiles: { id: "none" | (typeof BACKGROUND_PRESETS)[number]; label: string; src: string | null }[] = [
    { id: "none", label: texts.none, src: null },
    ...BACKGROUND_PRESETS.map((id) => ({ id, label: texts.presets[id], src: presetImageUrl(id) })),
  ];

  return (
    <div className="mt-4 border-t border-rule pt-3">
      <h4 className="text-sm font-bold text-ink">{texts.heading}</h4>
      <p className="mt-1 text-xs text-inkmute">{texts.pickHint}</p>
      <div role="group" aria-label={texts.heading} className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-5">
        {tiles.map((tile) => {
          const active = choice === tile.id;
          return (
            <button
              key={tile.id}
              type="button"
              aria-pressed={active}
              disabled={isPending}
              onClick={() => select(tile.id)}
              className={`group flex flex-col overflow-hidden rounded-md border-2 bg-paper text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-60 ${
                active ? "border-accent-strong" : "border-rule hover:border-inkmute"
              }`}
            >
              <span className="relative block aspect-[8/5] w-full bg-frost">
                {tile.src ? (
                  <Image src={tile.src} alt="" fill sizes="(min-width: 640px) 120px, 30vw" className="object-cover" />
                ) : (
                  <span aria-hidden className="absolute inset-0 flex items-center justify-center text-lg text-inkmute">
                    ∅
                  </span>
                )}
                {active && (
                  <span
                    aria-hidden
                    className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-accent-strong text-xs font-bold text-on-accent"
                  >
                    ✓
                  </span>
                )}
              </span>
              <span className="px-1.5 py-1 text-xs font-medium text-ink">{tile.label}</span>
            </button>
          );
        })}
      </div>
      {choice === "own" && <p className="mt-2 text-xs font-medium text-ink">{texts.ownActive}</p>}
      {message && (
        <p
          role={message.error ? "alert" : "status"}
          className={`mt-2 text-sm ${message.error ? "font-medium text-red-600" : "text-inkmute"}`}
        >
          {message.text}
        </p>
      )}
      <p className="mt-3 text-xs text-inkmute">{texts.hint}</p>
      <ImageUpload pollToken={pollToken} kind="hintergrund" hasImage={hasUpload} bare />
    </div>
  );
}
