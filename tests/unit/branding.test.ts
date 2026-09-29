import { DEFAULT_SITE_TITLE, MAX_SITE_TITLE_LENGTH, normalizeSiteTitle, resolveSiteTitle } from "@/lib/branding";

describe("normalizeSiteTitle", () => {
  it("leer oder nur Leerzeichen = Standard (null)", () => {
    expect(normalizeSiteTitle("")).toEqual({ value: null });
    expect(normalizeSiteTitle("   ")).toEqual({ value: null });
  });
  it("Standardtext selbst wird nicht gespeichert", () => {
    expect(normalizeSiteTitle(` ${DEFAULT_SITE_TITLE} `)).toEqual({ value: null });
  });
  it("kuerzt Leerraum", () => {
    expect(normalizeSiteTitle("  Grillfest   2026 ")).toEqual({ value: "Grillfest 2026" });
  });
  it("hoechstens 60 Zeichen", () => {
    expect(normalizeSiteTitle("x".repeat(MAX_SITE_TITLE_LENGTH))).toEqual({ value: "x".repeat(60) });
    expect(normalizeSiteTitle("x".repeat(MAX_SITE_TITLE_LENGTH + 1))).toEqual({ error: "SITE_TITLE_TOO_LONG" });
  });
});

describe("resolveSiteTitle", () => {
  it("faellt auf den Standard zurueck", () => {
    expect(resolveSiteTitle(null)).toBe(DEFAULT_SITE_TITLE);
    expect(resolveSiteTitle("Grillfest")).toBe("Grillfest");
  });
});
