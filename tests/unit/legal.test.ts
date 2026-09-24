import { OPERATOR, RETENTION_MONTHS, SUPERVISORY_AUTHORITY } from "@/lib/legal";

describe("Betreiberangaben (003/FR-003, FR-005)", () => {
  it("enthaelt vollstaendige Anbieterkennzeichnung", () => {
    for (const value of Object.values(OPERATOR)) {
      expect(value.trim()).not.toBe("");
    }
    expect(OPERATOR.email).toMatch(/^[^@\s]+@[^@\s]+\.[^@\s]+$/);
    expect(OPERATOR.postalCodeCity).toMatch(/^\d{5} /);
  });

  it("nennt die Aufsichtsbehoerde mit Anschrift", () => {
    expect(SUPERVISORY_AUTHORITY.postalCodeCity).toBe("91522 Ansbach");
  });

  it("loescht Abstimmungen nach 6 Monaten (FR-017)", () => {
    expect(RETENTION_MONTHS).toBe(6);
  });
});
