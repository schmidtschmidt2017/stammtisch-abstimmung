/**
 * Reine Logik fuer Pro-/Contra-Argumente (specs/002-pro-contra-argumente).
 * Ohne Server- oder Browser-Abhaengigkeiten, damit Server Actions, Client-
 * Komponenten und Unit-Tests dieselben Regeln nutzen.
 */

export type ArgumentSide = "pro" | "contra";

export interface ArgumentView {
  id: string;
  side: ArgumentSide;
  text: string;
  createdByName: string;
  /** ISO-Zeitpunkt der Erstellung (Sortierung bei Gleichstand, FR-004). */
  createdAt: string;
  agreementCount: number;
  agreedByMe: boolean;
  /** Darf der aktuelle Teilnehmer das Argument loeschen (FR-010)? */
  isMine: boolean;
  /** 009: Organisator darf den Verfasser sperren (Kennung bekannt, nicht er selbst). */
  canBlock?: boolean;
}

export type ArgumentValidationError =
  | "SIDE_REQUIRED"
  | "TEXT_REQUIRED"
  | "TEXT_TOO_LONG";

export const MAX_ARGUMENT_LENGTH = 300;

const SIDE_ORDER: Record<ArgumentSide, number> = { contra: 0, pro: 1 };

/**
 * Laenge in Unicode-Zeichen nach trim() - zaehlt wie Postgres char_length,
 * ein Emoji ist also 1 Zeichen (research.md Punkt 6).
 */
export function argumentLength(text: string): number {
  return [...text.trim()].length;
}

export function isArgumentSide(value: unknown): value is ArgumentSide {
  return value === "pro" || value === "contra";
}

/** FR-008: Reihenfolge der Pruefung wie im Contract - Seite zuerst. */
export function validateArgument(input: {
  side: string | null | undefined;
  text: string;
}): ArgumentValidationError | null {
  if (!isArgumentSide(input.side)) {
    return "SIDE_REQUIRED";
  }
  const length = argumentLength(input.text);
  if (length === 0) {
    return "TEXT_REQUIRED";
  }
  if (length > MAX_ARGUMENT_LENGTH) {
    return "TEXT_TOO_LONG";
  }
  return null;
}

export const ARGUMENT_ERROR_MESSAGES: Record<ArgumentValidationError, string> =
  {
    SIDE_REQUIRED: "Bitte wähle Contra oder Pro.",
    TEXT_REQUIRED: "Bitte gib ein Argument ein.",
    TEXT_TOO_LONG: `Das Argument darf höchstens ${MAX_ARGUMENT_LENGTH} Zeichen lang sein.`,
  };

/**
 * FR-004: erst Block Contra, dann Block Pro; je Block nach Zustimmungen
 * absteigend, bei Gleichstand das aeltere zuerst. Veraendert das Original
 * nicht.
 */
export function sortArguments<T extends ArgumentView>(list: readonly T[]): T[] {
  return [...list].sort(
    (a, b) =>
      SIDE_ORDER[a.side] - SIDE_ORDER[b.side] ||
      b.agreementCount - a.agreementCount ||
      // Als Zeitpunkt vergleichen, nicht als Text: Postgres liefert
      // Sekundenbruchteile unterschiedlich lang.
      Date.parse(a.createdAt) - Date.parse(b.createdAt),
  );
}

/** FR-001: Anzahl Pro- und Contra-Argumente. */
export function summarizeArguments(list: readonly ArgumentView[]): {
  pro: number;
  contra: number;
} {
  let pro = 0;
  let contra = 0;
  for (const argument of list) {
    if (argument.side === "pro") pro += 1;
    else contra += 1;
  }
  return { pro, contra };
}

/**
 * Haengt ein Argument am Ende seines Blocks an (FR-023: ein neues eigenes
 * Argument erscheint am Ende seines Blocks, ohne die Liste umzusortieren).
 */
export function appendToBlock(
  list: readonly ArgumentView[],
  argument: ArgumentView,
): ArgumentView[] {
  const insertAt =
    argument.side === "contra"
      ? list.filter((item) => item.side === "contra").length
      : list.length;
  // Contra-Argumente stehen immer vor Pro-Argumenten, daher ist der Index
  // hinter dem letzten Contra-Argument das Ende des Contra-Blocks.
  const result = [...list];
  result.splice(insertAt, 0, argument);
  return result;
}

/**
 * Eigene, vom Server schon bestaetigte Aenderung: der bestaetigte Stand des
 * Arguments, oder null, wenn es geloescht wurde.
 */
export type OwnChanges = ReadonlyMap<string, ArgumentView | null>;

/**
 * Ein Server-Stand kann aelter sein als eine eigene, schon bestaetigte
 * Aenderung: Server Actions laufen nacheinander, und "Stimmen speichern"
 * rendert seinen Stand erst, nachdem eine waehrenddessen geklickte Zustimmung
 * bestaetigt wurde. Wendet die eigenen Aenderungen auf den Stand an und
 * liefert in remaining, was der Stand noch nicht zeigt.
 */
export function applyOwnChanges(
  snapshot: readonly ArgumentView[],
  changes: OwnChanges,
): { snapshot: ArgumentView[]; remaining: Map<string, ArgumentView | null> } {
  const remaining = new Map<string, ArgumentView | null>();
  const result: ArgumentView[] = [];
  const seen = new Set<string>();

  for (const argument of snapshot) {
    seen.add(argument.id);
    const own = changes.get(argument.id);
    if (own === undefined) {
      result.push(argument);
    } else if (own === null) {
      // Veralteter Stand zeigt ein schon geloeschtes Argument noch.
      remaining.set(argument.id, null);
    } else if (own.agreedByMe !== argument.agreedByMe) {
      remaining.set(argument.id, own);
      result.push({
        ...argument,
        agreedByMe: own.agreedByMe,
        agreementCount: own.agreementCount,
      });
    } else {
      // Der Stand zeigt die eigene Aenderung bereits.
      result.push(argument);
    }
  }

  // Eigenes neues Argument fehlt: der Stand ist aelter als das Anlegen.
  // (Loeschen darf nur der Verfasser - das stuende dann als null in changes.)
  for (const [id, own] of changes) {
    if (own !== null && own.isMine && !seen.has(id)) {
      remaining.set(id, own);
      result.push(own);
    }
  }

  return { snapshot: result, remaining };
}

/**
 * Fuehrt neue Server-Daten mit der lokal angezeigten Liste zusammen
 * (research.md Punkt 3): bekannte Argumente behalten ihre Position und
 * uebernehmen die neuen Werte, neue werden ans Ende ihres Blocks gehaengt,
 * verschwundene entfallen. So springt nach eigenen Aktionen nichts weg.
 */
export function mergeArguments(
  previous: readonly ArgumentView[],
  next: readonly ArgumentView[],
): ArgumentView[] {
  const nextById = new Map(next.map((argument) => [argument.id, argument]));
  const knownIds = new Set(previous.map((argument) => argument.id));

  let merged: ArgumentView[] = previous
    .filter((argument) => nextById.has(argument.id))
    .map((argument) => nextById.get(argument.id)!);

  for (const argument of next) {
    if (!knownIds.has(argument.id)) {
      merged = appendToBlock(merged, argument);
    }
  }

  return merged;
}
