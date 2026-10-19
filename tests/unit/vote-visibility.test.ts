import {
  canChangeVoteVisibility,
  DEFAULT_VOTE_VISIBILITY,
  onlyOwnOptionIds,
  parseVoteVisibility,
  readVoteVisibility,
  votersByOption,
} from "@/lib/vote-visibility";
import { buildResultEmail, type PollResult } from "@/lib/result-mail";

describe("Geheim oder offen (016)", () => {
  it("neue Abstimmungen sind standardmaessig offen (FR-001)", () => {
    expect(DEFAULT_VOTE_VISIBILITY).toBe("open");
    expect(parseVoteVisibility("secret")).toBe("secret");
    expect(parseVoteVisibility("open")).toBe("open");
    expect(parseVoteVisibility(null)).toBe("open");
    expect(parseVoteVisibility("irgendwas")).toBe("open");
  });

  it("ein unbekannter Wert aus der Datenbank gilt sicherheitshalber als geheim", () => {
    expect(readVoteVisibility("open")).toBe("open");
    expect(readVoteVisibility("secret")).toBe("secret");
    expect(readVoteVisibility(undefined)).toBe("secret");
    expect(readVoteVisibility("OPEN")).toBe("secret");
  });

  it("umstellen geht nur, solange es keine Stimme gibt (FR-005)", () => {
    expect(canChangeVoteVisibility(0)).toBe(true);
    expect(canChangeVoteVisibility(1)).toBe(false);
  });

  const votes = [
    { option_id: "a", display_name: "Ben" },
    { option_id: "a", display_name: "anna" },
    { option_id: "b", display_name: "Cem" },
  ];

  it("offen: Namen je Vorschlag, alphabetisch und gefiltert (FR-002)", () => {
    const voters = votersByOption(votes, "open", (text) => text.replace("Cem", "***"));
    expect(voters.get("a")).toEqual(["anna", "Ben"]);
    expect(voters.get("b")).toEqual(["***"]);
    expect(voters.get("c")).toBeUndefined();
  });

  it("geheim: keine Namen (FR-003)", () => {
    expect(votersByOption(votes, "secret", (t) => t).size).toBe(0);
  });

  it("nur IDs von Vorschlaegen dieser Abstimmung zaehlen (FR-007)", () => {
    expect(onlyOwnOptionIds(["a", "fremd", "b", "a"], ["a", "b", "c"])).toEqual(["a", "b"]);
    expect(onlyOwnOptionIds(["fremd"], [])).toEqual([]);
  });
});

describe("Ergebnis-Mail mit Namen bei offenen Abstimmungen (016/FR-006)", () => {
  const base: PollResult = {
    title: "Wohin?",
    endsAt: new Date("2026-10-18T10:52:00Z"),
    url: "https://vegans.vercel.app/poll/x",
    options: [{ text: "Dill", createdByName: "Anna", voteCount: 2, arguments: [] }],
  };

  it("offen: nennt die Abstimmenden je Vorschlag in Text und HTML", () => {
    const mail = buildResultEmail({
      ...base,
      options: [{ ...base.options[0], voters: ["Anna", "Ben <b>"] }],
    });
    expect(mail.text).toContain("Gestimmt: Anna, Ben <b>");
    expect(mail.html).toContain("Gestimmt: Anna, Ben &lt;b&gt;");
  });

  it("geheim (ohne voters): keine Namenszeile", () => {
    const mail = buildResultEmail(base);
    expect(mail.text).not.toContain("Gestimmt:");
    expect(mail.html).not.toContain("Gestimmt:");
  });
});
