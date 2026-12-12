"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import {
  addArgumentAction,
  deleteArgumentAction,
  setAgreementAction,
} from "@/app/poll/[token]/argument-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  appendToBlock,
  applyOwnChanges,
  argumentLength,
  MAX_ARGUMENT_LENGTH,
  mergeArguments,
  summarizeArguments,
  validateArgument,
  type ArgumentSide,
  type ArgumentView,
  type OwnChanges,
} from "@/lib/arguments";
import { remainingArguments } from "@/lib/limits";
import { useMessages } from "@/components/i18n-provider";
import type { Messages } from "@/lib/i18n/messages";
import { useIsReadOnly } from "@/components/poll-status";
import {
  blockAuthorAction,
  moderateDeleteArgumentAction,
} from "@/app/poll/[token]/moderation-actions";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { OriginalNote } from "@/components/original-note";
import { pickTranslation } from "@/lib/translation-view";

function panelMessages(t: Messages) {
  return {
    NAME_REQUIRED: t.arguments.NAME_REQUIRED,
    UNKNOWN: t.common.saveFailed,
    GONE: t.arguments.GONE,
    OPTION_GONE: t.arguments.OPTION_GONE,
    RATE_LIMITED: t.rateLimit.write,
    POLL_ENDED: t.pollEnd.POLL_ENDED,
    BLOCKED: t.pollEnd.BLOCKED,
  } as const;
}

const SIDE_MARK: Record<ArgumentSide, string> = { pro: "+", contra: "−" };
/** Anzeige-Reihenfolge: Contra vor Pro (Bloecke, Auswahlknoepfe, Zusammenfassung). */
const SIDES = ["contra", "pro"] as const;

interface Notice {
  text: string;
  tone: "error" | "info";
}

/**
 * 002: Aufklappbarer Bereich mit Contra-/Pro-Argumenten unter einer Option.
 *
 * Haelt eine eigene, lokale Liste: eigene Aktionen aendern Zaehler und
 * Markierung sofort (optimistisch), ohne die Liste umzusortieren (FR-023).
 * Neue Server-Daten (z.B. nach "Stimmen speichern") werden per
 * mergeArguments uebernommen, ohne Positionen, Aufklapp-Zustand oder
 * Entwurf zu verlieren (FR-002).
 *
 * 004: Fuer Mitglieder (limitsApply) hoechstens 10 eigene Argumente je
 * Seite. Die verbleibende Anzahl kommt aus der lokalen Liste und stimmt
 * daher sofort nach eigenem Schreiben oder Loeschen (FR-016/FR-017).
 */
export function ArgumentPanel({
  pollToken,
  optionId,
  arguments: serverArguments,
  limitsApply,
  isOrganizer = false,
}: {
  pollToken: string;
  optionId: string;
  arguments: ArgumentView[];
  limitsApply: boolean;
  /** 009: Organisator darf jedes Argument loeschen und Verfasser sperren. */
  isOrganizer?: boolean;
}) {
  const panelId = useId();
  const router = useRouter();
  const t = useMessages();
  const a = t.arguments;
  const MESSAGES = panelMessages(t);
  // 006/009: nach dem Ende oder bei Sperre nur noch lesen - live (FR-006).
  const ended = useIsReadOnly();
  const [expanded, setExpanded] = useState(false);
  const [items, setItems] = useState(serverArguments);
  const [lastServerArguments, setLastServerArguments] = useState(serverArguments);
  const [side, setSide] = useState<ArgumentSide | null>(null);
  const [text, setText] = useState("");
  const [adding, setAdding] = useState(false);
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(new Set());
  const [notice, setNotice] = useState<Notice | null>(null);
  // 004: Seiten, fuer die der Server das Limit gemeldet hat, obwohl die
  // lokale Liste noch Platz zeigt (veralteter Tab). Gilt bis zum naechsten
  // Server-Stand oder eigenen Loeschen auf dieser Seite.
  const [serverFullSides, setServerFullSides] = useState<ReadonlySet<ArgumentSide>>(
    () => new Set(),
  );
  // Bestaetigte eigene Aenderungen, bis ein Server-Stand sie zeigt - siehe
  // applyOwnChanges.
  const [ownChanges, setOwnChanges] = useState<OwnChanges>(() => new Map());
  // Synchrone Sperre gegen Doppelklicks, bevor der State neu gerendert ist
  // (FR-024).
  const pendingRef = useRef(new Set<string>());
  const addingRef = useRef(false);
  // 021: "+ Pro-Argument"/"− Contra-Argument" oeffnen den Bereich und setzen
  // den Cursor gleich ins Eingabefeld.
  const inputRef = useRef<HTMLInputElement>(null);
  const [focusInput, setFocusInput] = useState(0);
  useEffect(() => {
    if (focusInput) inputRef.current?.focus();
  }, [focusInput]);

  function startWriting(chosen: ArgumentSide) {
    setExpanded(true);
    setSide(chosen);
    setFocusInput((count) => count + 1);
  }

  // Neue Server-Daten mit der lokalen Liste zusammenfuehren ("Informationen
  // aus vorherigen Renders speichern" statt useEffect).
  if (serverArguments !== lastServerArguments) {
    const { snapshot, remaining } = applyOwnChanges(serverArguments, ownChanges);
    setLastServerArguments(serverArguments);
    setOwnChanges(remaining);
    setItems((previous) => mergeArguments(previous, snapshot));
    setServerFullSides(new Set());
  }

  function rememberOwnChange(id: string, value: ArgumentView | null) {
    setOwnChanges((map) => new Map(map).set(id, value));
  }

  const summary = summarizeArguments(items);
  const length = argumentLength(text);
  const counted = remainingArguments(items);
  const remaining = {
    contra: serverFullSides.has("contra") ? 0 : counted.contra,
    pro: serverFullSides.has("pro") ? 0 : counted.pro,
  };
  const sideFull = (option: ArgumentSide) => limitsApply && remaining[option] === 0;
  const allFull = sideFull("contra") && sideFull("pro");

  function lock(id: string): boolean {
    if (pendingRef.current.has(id)) {
      return false;
    }
    pendingRef.current.add(id);
    setPendingIds(new Set(pendingRef.current));
    return true;
  }

  function unlock(id: string) {
    pendingRef.current.delete(id);
    setPendingIds(new Set(pendingRef.current));
  }

  function removeItem(id: string) {
    setItems((list) => list.filter((item) => item.id !== id));
  }

  async function toggleAgreement(argument: ArgumentView) {
    if (!lock(argument.id)) {
      return;
    }
    const agree = !argument.agreedByMe;
    setNotice(null);

    // Optimistisch: Zaehler und Markierung sofort umstellen (SC-002).
    setItems((list) =>
      list.map((item) =>
        item.id === argument.id
          ? {
              ...item,
              agreedByMe: agree,
              agreementCount: Math.max(0, item.agreementCount + (agree ? 1 : -1)),
            }
          : item,
      ),
    );

    try {
      const result = await setAgreementAction(pollToken, {
        argumentId: argument.id,
        agree,
      });

      if ("error" in result) {
        if (result.error === "NOT_FOUND") {
          removeItem(argument.id);
          rememberOwnChange(argument.id, null);
          setNotice({ text: MESSAGES.GONE, tone: "info" });
        } else {
          restore(argument);
          setNotice({ text: MESSAGES[result.error], tone: "error" });
        }
        return;
      }

      rememberOwnChange(argument.id, {
        ...argument,
        agreedByMe: result.agreed,
        agreementCount: result.agreementCount,
      });
      setItems((list) =>
        list.map((item) =>
          item.id === argument.id
            ? { ...item, agreedByMe: result.agreed, agreementCount: result.agreementCount }
            : item,
        ),
      );
    } catch {
      restore(argument);
      setNotice({ text: MESSAGES.UNKNOWN, tone: "error" });
    } finally {
      unlock(argument.id);
    }
  }

  /** FR-024: bei Fehlern den gespeicherten Stand wiederherstellen. */
  function restore(argument: ArgumentView) {
    setItems((list) =>
      list.map((item) =>
        item.id === argument.id
          ? {
              ...item,
              agreedByMe: argument.agreedByMe,
              agreementCount: argument.agreementCount,
            }
          : item,
      ),
    );
  }

  async function deleteArgument(argument: ArgumentView) {
    if (
      !window.confirm(
        a.confirmDelete,
      )
    ) {
      return;
    }
    if (!lock(argument.id)) {
      return;
    }
    setNotice(null);

    try {
      // 009: fremde Argumente loescht der Organisator ueber die Moderation.
      const result = argument.isMine
        ? await deleteArgumentAction(pollToken, { argumentId: argument.id })
        : await moderateDeleteArgumentAction(pollToken, { argumentId: argument.id });
      if ("error" in result) {
        if (result.error === "NOT_FOUND") {
          removeItem(argument.id);
          rememberOwnChange(argument.id, null);
          setNotice({ text: MESSAGES.GONE, tone: "info" });
        } else {
          setNotice({
            text:
              result.error in MESSAGES
                ? MESSAGES[result.error as keyof typeof MESSAGES]
                : MESSAGES.UNKNOWN,
            tone: "error",
          });
        }
        return;
      }
      removeItem(argument.id);
      rememberOwnChange(argument.id, null);
      setServerFullSides((sides) => {
        const next = new Set(sides);
        next.delete(argument.side);
        return next;
      });
    } catch {
      setNotice({ text: MESSAGES.UNKNOWN, tone: "error" });
    } finally {
      unlock(argument.id);
    }
  }

  /** 009/US4: Verfasser sperren (Organisator). */
  async function blockAuthor(argument: ArgumentView) {
    if (!window.confirm(a.confirmBlock)) {
      return;
    }
    if (!lock(argument.id)) {
      return;
    }
    setNotice(null);
    try {
      const result = await blockAuthorAction(pollToken, { kind: "argument", id: argument.id });
      if ("error" in result) {
        setNotice({
          text:
            result.error === "CANNOT_BLOCK"
              ? t.common.cannotBlock
              : MESSAGES.UNKNOWN,
          tone: "error",
        });
        return;
      }
      setNotice({ text: a.blocked(argument.createdByName), tone: "info" });
      router.refresh();
    } catch {
      setNotice({ text: MESSAGES.UNKNOWN, tone: "error" });
    } finally {
      unlock(argument.id);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (addingRef.current) {
      return;
    }

    const validationError = validateArgument({ side, text });
    if (validationError) {
      setNotice({ text: a[validationError], tone: "error" });
      return;
    }
    const chosenSide = side as ArgumentSide;
    if (sideFull(chosenSide)) {
      setNotice({ text: t.limits.argumentLimitReached[chosenSide], tone: "error" });
      return;
    }

    addingRef.current = true;
    setAdding(true);
    setNotice(null);

    try {
      const result = await addArgumentAction(pollToken, {
        optionId,
        side: chosenSide,
        text,
      });
      if ("error" in result) {
        const { error } = result;
        if (error === "ARGUMENT_LIMIT_REACHED") {
          setServerFullSides((sides) => new Set(sides).add(chosenSide));
        }
        const message =
          error === "NOT_FOUND"
            ? MESSAGES.OPTION_GONE
            : error === "ARGUMENT_LIMIT_REACHED"
              ? t.limits.argumentLimitReached[chosenSide]
              : error === "NAME_REQUIRED" ||
                  error === "UNKNOWN" ||
                  error === "RATE_LIMITED" ||
                  error === "POLL_ENDED" ||
                  error === "BLOCKED"
                ? MESSAGES[error]
                : a[error];
        // Text und Seitenwahl bleiben erhalten (FR-008/FR-024).
        setNotice({ text: message, tone: "error" });
        return;
      }

      setItems((list) => appendToBlock(list, result.argument));
      rememberOwnChange(result.argument.id, result.argument);
      setText("");
      setSide(null);
    } catch {
      setNotice({ text: MESSAGES.UNKNOWN, tone: "error" });
    } finally {
      addingRef.current = false;
      setAdding(false);
    }
  }

  return (
    <div className="mt-3 border-t border-rule pt-2">
      {/* Als Knopf erkennbar (Rahmen, Aktionswort, Pfeil im Kreis), damit
          klar ist, dass sich hier die Argumente aufklappen lassen. */}
      <button
        type="button"
        onClick={() => setExpanded((value) => !value)}
        aria-expanded={expanded}
        aria-controls={panelId}
        className={cn(
          // flex-wrap: auf schmalen Bildschirmen rutscht "Aufklappen" in die
          // naechste Zeile statt die Zusammenfassung zu ueberdecken (007/US3).
          "flex w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-md bg-paper px-3 py-2 text-left text-xs ring-1 transition hover:ring-accent-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong",
          // Immer auf bg-paper: auf bg-soft reicht der Kontrast von
          // text-accent-strong nicht (WCAG AA). Zustand zeigt der Rahmen.
          expanded ? "ring-accent" : "ring-rule",
        )}
      >
        <span className="min-w-0 flex-1 basis-[9rem]">
          <span className="font-semibold text-ink">{a.title}</span>{" "}
          <span className="text-inkmute">{a.counts(summary.contra, summary.pro)}</span>
        </span>
        <span className="ml-auto flex shrink-0 items-center gap-1.5 font-semibold text-accent-strong">
          {expanded ? a.collapse : a.expand}
          <ChevronDown
            aria-hidden
            className={cn(
              "size-5 rounded-full bg-accent p-0.5 text-on-accent transition-transform",
              expanded && "rotate-180",
            )}
          />
        </span>
      </button>

      {/* 021: direkt sichtbare Einstiege zum Schreiben, ohne erst aufzuklappen */}
      {!expanded && !ended && !allFull && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {(["pro", "contra"] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => startWriting(option)}
              disabled={sideFull(option)}
              className={cn(
                "rounded-full bg-paper px-3 py-1.5 text-xs font-bold ring-1 transition hover:bg-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong disabled:opacity-60",
                option === "pro" ? "text-accent-strong ring-accent" : "text-red-700 ring-red-300",
              )}
            >
              {a.write[option]}
            </button>
          ))}
          {items.length === 0 && <span className="text-xs text-inkmute">{a.noneYetCta}</span>}
        </div>
      )}

      {expanded && (
        <div id={panelId} className="mt-2 space-y-3">
          {items.length === 0 && (
            <p className="text-xs text-inkmute">{a.none}</p>
          )}

          {SIDES.map((blockSide) => {
            const blockItems = items.filter((item) => item.side === blockSide);
            if (blockItems.length === 0) {
              return null;
            }
            return (
              <section key={blockSide} aria-label={a.sideArguments[blockSide]}>
                <h3
                  className={cn(
                    "mb-1 text-xs font-bold uppercase tracking-wide",
                    blockSide === "pro" ? "text-accent-strong" : "text-red-700",
                  )}
                >
                  {SIDE_MARK[blockSide]} {a.side[blockSide]}
                </h3>
                <ul className="space-y-2">
                  {blockItems.map((argument) => (
                    <ArgumentItem
                      key={argument.id}
                      argument={argument}
                      pending={pendingIds.has(argument.id)}
                      readOnly={ended}
                      isOrganizer={isOrganizer}
                      onToggleAgreement={() => void toggleAgreement(argument)}
                      onDelete={() => void deleteArgument(argument)}
                      onBlock={() => void blockAuthor(argument)}
                    />
                  ))}
                </ul>
              </section>
            );
          })}

          {ended ? null : allFull && text === "" ? (
            <p className="rounded-md bg-paper p-2 text-xs text-inkmute ring-1 ring-rule">
              {t.limits.argumentsExhausted}
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-2">
              <div
                role="group"
                aria-label={a.chooseSide}
                aria-describedby={limitsApply ? `${panelId}-limits` : undefined}
                className="flex flex-wrap gap-2"
              >
                {SIDES.map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={side === option}
                    onClick={() => setSide(option)}
                    // Seite mit erreichtem Limit ist nicht waehlbar (FR-016).
                    disabled={adding || sideFull(option)}
                    className={cn(
                      "rounded-full px-3 py-1.5 text-xs font-bold ring-1 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong disabled:opacity-60",
                      side === option
                        ? option === "pro"
                          ? "bg-accent text-on-accent ring-accent"
                          : "bg-red-700 text-white ring-red-700"
                        : "bg-paper text-ink ring-rule hover:bg-soft",
                    )}
                  >
                    {SIDE_MARK[option]} {a.side[option]}
                  </button>
                ))}
              </div>
              {limitsApply && (
                <p id={`${panelId}-limits`} className="text-xs text-inkmute">
                  {t.limits.argumentsRemaining(remaining.contra, remaining.pro)}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Input
                  ref={inputRef}
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  // Waehrend des Speicherns gesperrt, sonst ginge ein neu
                  // begonnener Entwurf beim Leeren verloren. readOnly statt
                  // disabled, damit das Feld nach Enter den Fokus behaelt.
                  readOnly={adding}
                  placeholder={a.placeholder}
                  aria-label={a.label}
                  aria-describedby={`${panelId}-count`}
                  className="min-w-0 flex-1 basis-40"
                />
                <Button type="submit" disabled={adding} className="shrink-0">
                  {adding ? "…" : t.common.add}
                </Button>
              </div>
              <p
                id={`${panelId}-count`}
                className={cn(
                  "text-right text-xs",
                  length > MAX_ARGUMENT_LENGTH ? "font-bold text-red-600" : "text-inkmute",
                )}
              >
                {length}/{MAX_ARGUMENT_LENGTH}
              </p>
            </form>
          )}

          {notice && (
            <p
              role={notice.tone === "error" ? "alert" : "status"}
              className={cn(
                "text-sm font-medium",
                notice.tone === "error" ? "text-red-600" : "text-inkmute",
              )}
            >
              {notice.text}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function ArgumentItem({
  argument,
  pending,
  readOnly,
  isOrganizer,
  onToggleAgreement,
  onDelete,
  onBlock,
}: {
  argument: ArgumentView;
  pending: boolean;
  readOnly: boolean;
  isOrganizer: boolean;
  onToggleAgreement: () => void;
  onDelete: () => void;
  onBlock: () => void;
}) {
  const agreed = argument.agreedByMe;
  // 021: Argument in der Sprache des Betrachters, Original aufklappbar.
  const shown = pickTranslation(argument.text, argument.textTranslated);
  const t = useMessages();
  const a = t.arguments;
  // Eigene Argumente loeschen nur solange offen; der Organisator moderiert
  // auch nach dem Ende (009).
  const canDelete = isOrganizer || (argument.isMine && !readOnly);
  return (
    <li
      className={cn(
        "rounded p-2 ring-1 ring-rule",
        // 009/FR-006: eigenes Argument leicht hervorgehoben
        argument.isMine ? "bg-mine" : "bg-paper",
      )}
    >
      <p className="break-words text-sm text-ink">
        <span
          aria-hidden
          className={cn(
            "mr-1 font-bold",
            argument.side === "pro" ? "text-accent-strong" : "text-red-700",
          )}
        >
          {SIDE_MARK[argument.side]}
        </span>
        <span className="sr-only">{a.side[argument.side]}: </span>
        {shown.shown}
      </p>
      <OriginalNote original={shown.original} />
      {/* flex-wrap + Mindestbreite: bei grosser Schrift rutscht der
          Zustimmen-Knopf unter den Namen, statt ihn Buchstabe fuer
          Buchstabe zusammenzudruecken oder aus der Karte zu ragen. */}
      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <p className="min-w-[6rem] flex-1 break-words text-xs text-inkmute">
          {t.common.by(argument.createdByName)}
          {argument.isMine && t.common.you}
          {canDelete && (
            <>
              {" · "}
              <button
                type="button"
                onClick={onDelete}
                disabled={pending}
                className="-my-1 px-1 py-1 font-medium text-inkmute underline hover:text-red-700 disabled:opacity-60"
              >
                {a.delete}
              </button>
            </>
          )}
          {isOrganizer && argument.canBlock && (
            <>
              {" · "}
              <button
                type="button"
                onClick={onBlock}
                disabled={pending}
                className="-my-1 px-1 py-1 font-medium text-inkmute underline hover:text-red-700 disabled:opacity-60"
              >
                {a.block}
              </button>
            </>
          )}
        </p>
        <button
          type="button"
          onClick={onToggleAgreement}
          disabled={pending || readOnly}
          aria-pressed={agreed}
          className={cn(
            "ml-auto max-w-full shrink-0 rounded-full px-2.5 py-1.5 text-xs font-semibold ring-1 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-strong disabled:opacity-60",
            agreed
              ? "bg-accent text-on-accent ring-accent"
              : "bg-paper text-ink ring-rule hover:bg-soft",
          )}
        >
          <span aria-hidden>👍</span> {argument.agreementCount}{" "}
          {agreed ? a.agreed : a.agree}
        </button>
      </div>
    </li>
  );
}
