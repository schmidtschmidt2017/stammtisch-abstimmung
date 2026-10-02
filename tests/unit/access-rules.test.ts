import { accessDeniedLogEntry, decideOrganizerAccess, decideWriteAccess } from "@/lib/access-rules";

describe("decideOrganizerAccess", () => {
  it("erlaubt dem Organisator", () => {
    expect(decideOrganizerAccess(true, "organizer")).toBeNull();
  });

  it("unterscheidet: Abstimmung fehlt = NOT_FOUND", () => {
    expect(decideOrganizerAccess(false, null)).toBe("NOT_FOUND");
  });

  it("Mitglied = FORBIDDEN", () => {
    expect(decideOrganizerAccess(true, "member")).toBe("FORBIDDEN");
  });

  it("alte Abstimmung ohne Organisator: niemand hat Organisator-Rechte", () => {
    expect(decideOrganizerAccess(true, "unrestricted")).toBe("FORBIDDEN");
  });
});

describe("decideWriteAccess", () => {
  it("erlaubt, wenn offen und nicht gesperrt", () => {
    expect(decideWriteAccess({ ended: false, blocked: false })).toBeNull();
  });

  it("beendet = POLL_ENDED", () => {
    expect(decideWriteAccess({ ended: true, blocked: false })).toBe("POLL_ENDED");
  });

  it("gesperrt = BLOCKED", () => {
    expect(decideWriteAccess({ ended: false, blocked: true })).toBe("BLOCKED");
  });

  it("beendet geht vor gesperrt (gleiche Reihenfolge wie bisher)", () => {
    expect(decideWriteAccess({ ended: true, blocked: true })).toBe("POLL_ENDED");
  });
});

describe("accessDeniedLogEntry", () => {
  it("nennt Aktion und Grund, aber keine Kennungen", () => {
    expect(accessDeniedLogEntry("setPollEnd", "FORBIDDEN")).toEqual([
      "[auth] denied",
      { action: "setPollEnd", reason: "FORBIDDEN" },
    ]);
  });
});
