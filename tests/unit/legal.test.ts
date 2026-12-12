import { LEGAL_STAND, OPERATOR, RETENTION_MONTHS, SUPERVISORY_AUTHORITY } from "@/lib/legal";
import { getMessages } from "@/lib/i18n/messages";

const de = getMessages("de");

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

describe("014: KI-Hinweis bei der Erhebung (Art. 13 DSGVO)", () => {
  it("nennt KI-Zusammenfassung und beide moeglichen Anbieter", () => {
    expect(de.legal.aiProviderNotice).toContain("KI-Zusammenfassung");
    expect(de.legal.aiProviderNotice).toContain("Anthropic");
    expect(de.legal.aiProviderNotice).toContain("OpenAI");
  });
  it("Stand der Erklaerung ist aktualisiert", () => {
    expect(LEGAL_STAND).toBe("Dezember 2026");
  });
});
