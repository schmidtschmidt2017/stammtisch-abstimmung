import {
  appendToBlock,
  applyOwnChanges,
  argumentLength,
  mergeArguments,
  sortArguments,
  summarizeArguments,
  validateArgument,
  type ArgumentView,
} from "@/lib/arguments";

function arg(
  id: string,
  side: ArgumentView["side"],
  agreementCount: number,
  createdAt = "2026-09-23T10:00:00.000Z",
): ArgumentView {
  return {
    id,
    side,
    text: `Argument ${id}`,
    createdByName: "Anna",
    createdAt,
    agreementCount,
    agreedByMe: false,
    isMine: false,
  };
}

describe("argumentLength", () => {
  it("zaehlt Unicode-Zeichen wie die Datenbank (Emoji = 1)", () => {
    expect(argumentLength("👍")).toBe(1);
    expect(argumentLength("Grüße 😀")).toBe(7);
  });

  it("ignoriert Leerzeichen am Rand", () => {
    expect(argumentLength("  gut  ")).toBe(3);
  });
});

describe("validateArgument (FR-008)", () => {
  it("verlangt zuerst eine Seite", () => {
    expect(validateArgument({ side: null, text: "" })).toBe("SIDE_REQUIRED");
    expect(validateArgument({ side: "neutral", text: "gut" })).toBe("SIDE_REQUIRED");
  });

  it("verlangt Text, der nicht nur aus Leerzeichen besteht", () => {
    expect(validateArgument({ side: "pro", text: "   " })).toBe("TEXT_REQUIRED");
  });

  it("erlaubt genau 300 Zeichen und lehnt 301 ab", () => {
    expect(validateArgument({ side: "contra", text: "a".repeat(300) })).toBeNull();
    expect(validateArgument({ side: "contra", text: "a".repeat(301) })).toBe(
      "TEXT_TOO_LONG",
    );
  });

  it("zaehlt Leerzeichen am Rand nicht zur Laenge", () => {
    expect(validateArgument({ side: "pro", text: ` ${"a".repeat(300)} ` })).toBeNull();
  });
});

describe("sortArguments (FR-004)", () => {
  it("zeigt Contra vor Pro, je Block nach Zustimmungen absteigend (US2/AC5)", () => {
    const list = [
      arg("p1", "pro", 1),
      arg("c2", "contra", 2),
      arg("p5", "pro", 5),
      arg("c4", "contra", 4),
      arg("p3", "pro", 3),
    ];

    expect(sortArguments(list).map((a) => a.id)).toEqual(["c4", "c2", "p5", "p3", "p1"]);
  });

  it("stellt bei Gleichstand das aeltere Argument nach oben", () => {
    const list = [
      arg("neu", "pro", 2, "2026-09-23T12:00:00.000Z"),
      arg("alt", "pro", 2, "2026-09-23T09:00:00.000Z"),
    ];

    expect(sortArguments(list).map((a) => a.id)).toEqual(["alt", "neu"]);
  });

  it("vergleicht Zeitpunkte, nicht Text (unterschiedlich lange Sekundenbruchteile)", () => {
    const list = [
      arg("spaeter", "pro", 0, "2026-09-23T10:00:00.2+00:00"),
      arg("frueher", "pro", 0, "2026-09-23T10:00:00.12345+00:00"),
    ];

    expect(sortArguments(list).map((a) => a.id)).toEqual(["frueher", "spaeter"]);
  });

  it("veraendert das Original-Array nicht", () => {
    const list = [arg("a", "pro", 0), arg("b", "contra", 0)];
    const copy = [...list];

    sortArguments(list);

    expect(list).toEqual(copy);
  });
});

describe("summarizeArguments (FR-001)", () => {
  it("zaehlt Pro und Contra", () => {
    expect(
      summarizeArguments([arg("a", "pro", 0), arg("b", "pro", 0), arg("c", "contra", 0)]),
    ).toEqual({ pro: 2, contra: 1 });
    expect(summarizeArguments([])).toEqual({ pro: 0, contra: 0 });
  });
});

describe("appendToBlock (FR-023)", () => {
  const list = [arg("c1", "contra", 3), arg("c2", "contra", 0), arg("p1", "pro", 1)];

  it("haengt ein Contra-Argument ans Ende des Contra-Blocks", () => {
    expect(appendToBlock(list, arg("neu", "contra", 0)).map((a) => a.id)).toEqual([
      "c1",
      "c2",
      "neu",
      "p1",
    ]);
  });

  it("haengt ein Pro-Argument ans Ende der Liste", () => {
    expect(appendToBlock(list, arg("neu", "pro", 0)).map((a) => a.id)).toEqual([
      "c1",
      "c2",
      "p1",
      "neu",
    ]);
  });
});

describe("mergeArguments (research.md Punkt 3)", () => {
  it("behaelt die Reihenfolge trotz geaenderter Zaehler und uebernimmt die Werte", () => {
    const previous = [arg("a", "pro", 0), arg("b", "pro", 0)];
    const next = sortArguments([arg("a", "pro", 0), arg("b", "pro", 5)]);

    const merged = mergeArguments(previous, next);

    expect(merged.map((a) => a.id)).toEqual(["a", "b"]);
    expect(merged[1].agreementCount).toBe(5);
  });

  it("haengt neue Argumente ans Ende ihres Blocks und entfernt geloeschte", () => {
    const previous = [arg("c1", "contra", 0), arg("weg", "contra", 0), arg("p1", "pro", 0)];
    const next = [arg("neuP", "pro", 9), arg("neuC", "contra", 9), arg("p1", "pro", 0), arg("c1", "contra", 0)];

    expect(mergeArguments(previous, next).map((a) => a.id)).toEqual([
      "c1",
      "neuC",
      "p1",
      "neuP",
    ]);
  });
});

describe("applyOwnChanges (veralteter Server-Stand)", () => {
  it("setzt eine bestaetigte Zustimmung gegen einen veralteten Stand durch", () => {
    const stale = [arg("a", "pro", 0)];
    const changes = new Map([["a", { ...arg("a", "pro", 1), agreedByMe: true }]]);

    const { snapshot, remaining } = applyOwnChanges(stale, changes);

    expect(snapshot[0]).toMatchObject({ id: "a", agreedByMe: true, agreementCount: 1 });
    expect(remaining.has("a")).toBe(true);
  });

  it("vergisst die Aenderung, sobald der Stand sie zeigt", () => {
    const fresh = [{ ...arg("a", "pro", 1), agreedByMe: true }];
    const changes = new Map([["a", { ...arg("a", "pro", 1), agreedByMe: true }]]);

    const { snapshot, remaining } = applyOwnChanges(fresh, changes);

    expect(snapshot).toEqual(fresh);
    expect(remaining.size).toBe(0);
  });

  it("blendet ein schon geloeschtes Argument aus einem veralteten Stand aus", () => {
    const stale = [arg("weg", "contra", 0), arg("b", "pro", 0)];
    const changes = new Map<string, ArgumentView | null>([["weg", null]]);

    const { snapshot, remaining } = applyOwnChanges(stale, changes);

    expect(snapshot.map((a) => a.id)).toEqual(["b"]);
    expect(remaining.get("weg")).toBeNull();
    expect(applyOwnChanges([arg("b", "pro", 0)], remaining).remaining.size).toBe(0);
  });

  it("ergaenzt ein eigenes neues Argument, das im veralteten Stand fehlt", () => {
    const mine = { ...arg("neu", "pro", 0), isMine: true };
    const changes = new Map([["neu", mine]]);

    const { snapshot, remaining } = applyOwnChanges([arg("a", "pro", 0)], changes);

    expect(snapshot.map((a) => a.id)).toEqual(["a", "neu"]);
    expect(remaining.has("neu")).toBe(true);
  });

  it("ergaenzt fremde Argumente nicht, die der Verfasser inzwischen geloescht hat", () => {
    const foreign = { ...arg("fremd", "pro", 1), agreedByMe: true, isMine: false };
    const changes = new Map([["fremd", foreign]]);

    const { snapshot, remaining } = applyOwnChanges([], changes);

    expect(snapshot).toEqual([]);
    expect(remaining.size).toBe(0);
  });
});
