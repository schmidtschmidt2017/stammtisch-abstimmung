"use client";

import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { useLocale, useMessages } from "@/components/i18n-provider";
import { rich } from "@/lib/i18n/rich";
import { formatBerlin, isPollEnded } from "@/lib/poll-end";

/**
 * 006: Status "beendet" fuer die ganze Seite - live (FR-006). Grundlage ist
 * die Serverzeit: der Versatz zur Geraeteuhr wird beim ersten Rendern
 * gemerkt (Edge Case "falsche Geraeteuhr").
 */

interface PollStatus {
  endsAt: string | null;
  ended: boolean;
  /** 009: vom Organisator gesperrt. */
  blocked: boolean;
  /** Serverzeit - Geraetezeit in ms. */
  offset: number;
}

const PollStatusContext = createContext<PollStatus>({
  endsAt: null,
  ended: false,
  blocked: false,
  offset: 0,
});

export function PollStatusProvider({
  endsAt,
  serverNow,
  blocked = false,
  children,
}: {
  endsAt: string | null;
  serverNow: number;
  blocked?: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  const [offset] = useState(() => serverNow - Date.now());
  const [ended, setEnded] = useState(() => isPollEnded(endsAt, serverNow));
  const [lastEndsAt, setLastEndsAt] = useState(endsAt);

  // Organisator hat das Ende geaendert: Status neu bestimmen
  // ("Informationen aus vorherigen Renders speichern" statt useEffect).
  if (endsAt !== lastEndsAt) {
    setLastEndsAt(endsAt);
    setEnded(isPollEnded(endsAt, serverNow));
  }

  useEffect(() => {
    if (!endsAt || ended) {
      return;
    }
    const timer = setInterval(() => {
      if (isPollEnded(endsAt, Date.now() + offset)) {
        setEnded(true);
        // Server rendert die Seite dann in der Nur-Lesen-Ansicht (FR-005).
        router.refresh();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [endsAt, ended, offset, router]);

  return (
    <PollStatusContext.Provider value={{ endsAt, ended, blocked, offset }}>
      {children}
    </PollStatusContext.Provider>
  );
}

/** true, sobald das Ende erreicht ist (live). */
export function useIsEnded(): boolean {
  return useContext(PollStatusContext).ended;
}

/** 009: nur lesen - beendet (live) oder vom Organisator gesperrt. */
export function useIsReadOnly(): boolean {
  const { ended, blocked } = useContext(PollStatusContext);
  return ended || blocked;
}

/** 009/US4: Hinweis fuer Gesperrte. */
export function BlockedNotice() {
  const { blocked } = useContext(PollStatusContext);
  const t = useMessages();
  if (!blocked) {
    return null;
  }
  return (
    <p role="status" className="mt-4 rounded-md bg-paper p-3 text-sm font-medium text-red-700 ring-2 ring-red-700">
      {t.pollEnd.BLOCKED}
    </p>
  );
}

/** Aktuelle Zeit (Serverzeit), sekuendlich aktualisiert. */
function useNow(serverNow: number): number {
  const { offset } = useContext(PollStatusContext);
  // Startwert = Serverzeit, damit Server und Browser dasselbe rendern.
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    const tick = () => setNow(Date.now() + offset);
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [offset]);
  return now;
}

/** FR-003 / US2-AC1: Ende und aktuelle Zeit, nach dem Ende der Hinweis. */
export function PollEndNotice({ serverNow }: { serverNow: number }) {
  const { endsAt, ended } = useContext(PollStatusContext);
  const now = useNow(serverNow);
  const locale = useLocale();
  const t = useMessages().status;

  if (!endsAt) {
    return null;
  }
  const end = formatBerlin(new Date(endsAt), false, locale);
  const current = formatBerlin(new Date(now), true, locale);

  if (ended) {
    return (
      <div
        role="status"
        className="mt-4 rounded-md bg-paper p-3 text-sm text-ink ring-2 ring-red-700"
      >
        <p className="font-bold text-red-700">{t.ended}</p>
        <p className="mt-1">
          {t.now} <span className="tabular-nums">{current}</span>
        </p>
        <p>{rich(t.endedAt, { end: <strong>{end}</strong> })}</p>
        <p className="mt-1 text-inkmute">{t.readOnly}</p>
      </div>
    );
  }

  return (
    <div className="mt-4 rounded-md bg-paper p-3 text-sm text-ink ring-1 ring-rule">
      <p className="text-inkmute">
        {t.now} <span className="tabular-nums">{current}</span>
      </p>
      <p className="mt-0.5">{rich(t.endsAt, { end: <strong>{end}</strong> })}</p>
    </div>
  );
}
