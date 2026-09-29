import { buildSummaryText, rankOptions, whatsappUrl } from "@/lib/summary";

describe("rankOptions (009)", () => {
  it("vergibt bei Gleichstand denselben Platz", () => {
    const ranked = rankOptions([
      { text: "B", voteCount: 3 },
      { text: "A", voteCount: 5 },
      { text: "C", voteCount: 3 },
      { text: "D", voteCount: 0 },
    ]);
    expect(ranked.map((o) => `${o.rank}${o.text}`)).toEqual(["1A", "2B", "2C", "4D"]);
  });
});

describe("buildSummaryText (009/FR-002)", () => {
  const options = [
    { text: "Kino", voteCount: 1 },
    { text: "Wandern", voteCount: 4 },
  ];

  it("beschreibt das Ergebnis ohne 'Gewinner'", () => {
    const text = buildSummaryText({
      title: "Ausflug",
      options,
      url: "https://vegans.vercel.app/poll/x",
      ended: true,
      at: new Date("2026-09-29T17:30:00Z"),
    });
    expect(text).toBe(
      "Ergebnis: Ausflug\nBeendet am Di., 29.09.2026, 19:30 Uhr\n\n1. Wandern – 4 Stimmen\n2. Kino – 1 Stimme\n\nhttps://vegans.vercel.app/poll/x",
    );
    expect(text.toLowerCase()).not.toContain("gewinner");
  });

  it("kennzeichnet einen Zwischenstand", () => {
    const text = buildSummaryText({ title: "Ausflug", options: [], url: "u", ended: false, at: new Date("2026-09-29T17:30:00Z") });
    expect(text).toContain("Zwischenstand: Ausflug\nStand Di., 29.09.2026, 19:30 Uhr");
    expect(text).toContain("Keine Vorschläge.");
  });

  it("baut einen WhatsApp-Link", () => {
    expect(whatsappUrl("a b\nc")).toBe("https://wa.me/?text=a%20b%0Ac");
  });
});
