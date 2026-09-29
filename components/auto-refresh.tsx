"use client";

import { useRouter } from "next/navigation";
import { startTransition, useEffect } from "react";

export const AUTO_REFRESH_SECONDS = 20;

/**
 * 010: Holt den Stand der Abstimmung regelmaessig neu vom Server
 * (FR-001/FR-002). router.refresh() rendert nur die Server-Teile neu -
 * Eingaben, Aufklapp-Zustand und ungespeicherte Haekchen in den
 * Client-Komponenten bleiben erhalten (FR-003). Im Hintergrund-Tab wird
 * nichts abgerufen.
 */
export function AutoRefresh() {
  const router = useRouter();

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") {
        startTransition(() => router.refresh());
      }
    };
    const timer = setInterval(refresh, AUTO_REFRESH_SECONDS * 1000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);

  return null;
}
