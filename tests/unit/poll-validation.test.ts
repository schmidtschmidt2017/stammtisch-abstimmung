import { isValidTitle, isValidOptionText } from "@/lib/validation";

describe("isValidTitle (FR-001/FR-002)", () => {
  it("akzeptiert einen Titel mit 3-120 Zeichen", () => {
    expect(isValidTitle("Ausflug")).toBe(true);
    expect(isValidTitle("abc")).toBe(true);
    expect(isValidTitle("a".repeat(120))).toBe(true);
  });

  it("lehnt einen zu kurzen Titel ab", () => {
    expect(isValidTitle("ab")).toBe(false);
  });

  it("lehnt einen zu langen Titel ab", () => {
    expect(isValidTitle("a".repeat(121))).toBe(false);
  });

  it("lehnt einen leeren oder nur aus Leerzeichen bestehenden Titel ab", () => {
    expect(isValidTitle("")).toBe(false);
    expect(isValidTitle("   ")).toBe(false);
  });

  it("trimmt Leerzeichen vor der Laengenpruefung", () => {
    expect(isValidTitle("  abc  ")).toBe(true);
  });
});

describe("isValidOptionText (FR-010)", () => {
  it("akzeptiert nicht-leeren Text", () => {
    expect(isValidOptionText("Wandern")).toBe(true);
  });

  it("lehnt leeren oder nur aus Leerzeichen bestehenden Text ab", () => {
    expect(isValidOptionText("")).toBe(false);
    expect(isValidOptionText("   ")).toBe(false);
  });
});
