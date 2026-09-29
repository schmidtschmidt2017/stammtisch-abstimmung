"use client";

import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

/**
 * 011/FR-003: Eigenes Hintergrundbild dieser Abstimmung. Wird direkt in
 * <body> gehaengt und liegt damit genau ueber dem Standard-Hintergrund des
 * Layouts, aber unter Kopfzeile und Inhalt.
 */
export function PollBackground({ url }: { url: string }) {
  // Erst im Browser rendern (Portal braucht document.body).
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  if (!mounted) {
    return null;
  }
  return createPortal(
    <div
      aria-hidden
      data-poll-background
      className="pointer-events-none fixed inset-0 z-0 bg-frost bg-cover bg-center"
      style={{ backgroundImage: `url("${url}")` }}
    >
      <div className="absolute inset-0 bg-black/10" />
    </div>,
    document.body,
  );
}
