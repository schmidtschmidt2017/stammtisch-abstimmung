import { buildResultEmail, isValidEmail, type PollResult } from "@/lib/result-mail";

const result: PollResult = {
  title: "Ausflug\r\nBcc: x",
  endsAt: new Date("2026-09-29T17:30:00Z"),
  url: "https://vegans.vercel.app/poll/abc",
  options: [
    { text: "Kino", createdByName: "Anna", voteCount: 1, arguments: [] },
    {
      text: "Wandern <b>",
      createdByName: "Ben",
      voteCount: 3,
      arguments: [
        { side: "pro", text: "Frische Luft", createdByName: "Ben", agreementCount: 2 },
        { side: "contra", text: "Regen", createdByName: "Cem", agreementCount: 1 },
        { side: "pro", text: "Günstig", createdByName: "Anna", agreementCount: 5 },
      ],
    },
  ],
};

describe("buildResultEmail (007/FR-005)", () => {
  const email = buildResultEmail(result);

  it("hat einen einzeiligen Betreff", () => {
    expect(email.subject).toBe("Ergebnis: Ausflug Bcc: x");
  });

  it("sortiert nach Stimmen und nennt Endzeit in deutscher Zeit", () => {
    expect(email.text).toContain("beendet (Di., 29.09.2026, 19:30 Uhr)");
    expect(email.text.indexOf("1. Wandern")).toBeLessThan(email.text.indexOf("2. Kino"));
    expect(email.text).toContain("3 Stimmen");
    expect(email.text).toContain("1 Stimme (von Anna)");
  });

  it("listet Contra vor Pro, je Seite nach Zustimmungen", () => {
    const contra = email.text.indexOf("Contra: Regen");
    const pro5 = email.text.indexOf("Pro: Günstig – 5 Zustimmungen");
    const pro2 = email.text.indexOf("Pro: Frische Luft – 2 Zustimmungen");
    expect(contra).toBeGreaterThan(-1);
    expect(contra).toBeLessThan(pro5);
    expect(pro5).toBeLessThan(pro2);
    expect(email.text).toContain("1 Zustimmung (von Cem)");
  });

  it("enthaelt den Link und escaped HTML", () => {
    expect(email.text).toContain("Zur Abstimmung: https://vegans.vercel.app/poll/abc");
    expect(email.html).toContain("Wandern &lt;b&gt;");
    expect(email.html).not.toContain("Wandern <b>");
    expect(email.html).toContain('href="https://vegans.vercel.app/poll/abc"');
  });

  it("kommt ohne Vorschlaege aus", () => {
    const empty = buildResultEmail({ ...result, options: [] });
    expect(empty.text).toContain("Keine Vorschläge.");
  });
});

describe("isValidEmail (007/FR-002)", () => {
  it("akzeptiert normale Adressen", () => {
    expect(isValidEmail("orga@example.de")).toBe(true);
  });

  it("lehnt Unsinn und zu lange Adressen ab", () => {
    expect(isValidEmail("orga")).toBe(false);
    expect(isValidEmail("orga@example")).toBe(false);
    expect(isValidEmail("a b@example.de")).toBe(false);
    expect(isValidEmail(`${"a".repeat(250)}@example.de`)).toBe(false);
  });
});
