import {
  berlinLocalToUtc,
  formatBerlin,
  isPollEnded,
  utcToBerlinLocalInput,
  validateEnd,
} from "@/lib/poll-end";

describe("berlinLocalToUtc (006)", () => {
  it("rechnet Sommerzeit (UTC+2) um", () => {
    expect(berlinLocalToUtc("2026-07-01T12:00")?.toISOString()).toBe("2026-07-01T10:00:00.000Z");
  });

  it("rechnet Winterzeit (UTC+1) um", () => {
    expect(berlinLocalToUtc("2026-12-01T12:00")?.toISOString()).toBe("2026-12-01T11:00:00.000Z");
  });

  it("stimmt an den Umstellungstagen", () => {
    expect(berlinLocalToUtc("2026-03-29T03:30")?.toISOString()).toBe("2026-03-29T01:30:00.000Z");
    expect(berlinLocalToUtc("2026-03-29T01:30")?.toISOString()).toBe("2026-03-29T00:30:00.000Z");
    expect(berlinLocalToUtc("2026-10-25T12:00")?.toISOString()).toBe("2026-10-25T11:00:00.000Z");
  });

  it("legt eine nicht existierende Uhrzeit auf eine gueltige", () => {
    const result = berlinLocalToUtc("2026-03-29T02:30");
    expect(result).not.toBeNull();
    expect(["2026-03-29T01:30:00.000Z", "2026-03-29T00:30:00.000Z"]).toContain(result?.toISOString());
  });

  it("lehnt ungueltige Eingaben ab", () => {
    expect(berlinLocalToUtc("")).toBeNull();
    expect(berlinLocalToUtc("29.09.2026 19:30")).toBeNull();
    expect(berlinLocalToUtc("2026-02-31T10:00")).toBeNull();
    expect(berlinLocalToUtc("2026-13-01T10:00")).toBeNull();
  });

  it("ist umkehrbar fuer die Formular-Vorbelegung", () => {
    const date = berlinLocalToUtc("2026-11-03T08:05")!;
    expect(utcToBerlinLocalInput(date)).toBe("2026-11-03T08:05");
  });
});

describe("formatBerlin", () => {
  it("zeigt deutsche Zeit mit Wochentag", () => {
    expect(formatBerlin(new Date("2026-09-29T17:30:00Z"))).toBe("Di., 29.09.2026, 19:30 Uhr");
    expect(formatBerlin(new Date("2026-12-01T11:00:00Z"))).toBe("Di., 01.12.2026, 12:00 Uhr");
  });

  it("kann Sekunden zeigen", () => {
    expect(formatBerlin(new Date("2026-09-29T17:30:05Z"), true)).toBe("Di., 29.09.2026, 19:30:05 Uhr");
  });
});

describe("validateEnd (006/FR-002)", () => {
  const now = new Date("2026-09-28T10:00:00Z");

  it("erlaubt ein Ende in der Zukunft", () => {
    expect(validateEnd(new Date("2026-09-28T10:01:00Z"), now)).toBeNull();
  });

  it("lehnt jetzt und Vergangenheit ab", () => {
    expect(validateEnd(now, now)).toBe("END_IN_PAST");
    expect(validateEnd(new Date("2026-09-27T10:00:00Z"), now)).toBe("END_IN_PAST");
  });

  it("lehnt mehr als 6 Monate ab", () => {
    expect(validateEnd(new Date("2027-03-28T09:59:00Z"), now)).toBeNull();
    expect(validateEnd(new Date("2027-03-29T10:00:00Z"), now)).toBe("END_TOO_FAR");
  });

  it("lehnt fehlende Werte ab", () => {
    expect(validateEnd(null, now)).toBe("END_INVALID");
  });
});

describe("isPollEnded", () => {
  const end = "2026-09-28T10:00:00.000Z";

  it("ist ohne Ende nie beendet", () => {
    expect(isPollEnded(null, Date.now())).toBe(false);
  });

  it("gilt ab dem Endzeitpunkt als beendet", () => {
    expect(isPollEnded(end, Date.parse(end) - 1)).toBe(false);
    expect(isPollEnded(end, Date.parse(end))).toBe(true);
    expect(isPollEnded(end, new Date(Date.parse(end) + 1000))).toBe(true);
  });
});
