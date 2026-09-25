import { generateAdminKey, hashAdminKey, isValidAdminKey } from "@/lib/admin-key";

describe("generateAdminKey (004/FR-001)", () => {
  it("erzeugt einen langen, URL-sicheren Schluessel", () => {
    const key = generateAdminKey();
    expect(key.length).toBeGreaterThanOrEqual(43);
    expect(key).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("erzeugt bei jedem Aufruf einen anderen Schluessel", () => {
    expect(generateAdminKey()).not.toBe(generateAdminKey());
  });
});

describe("hashAdminKey (004/FR-002)", () => {
  it("liefert 64 Hex-Zeichen, immer gleich fuer denselben Schluessel", () => {
    const hash = hashAdminKey("geheim");
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hashAdminKey("geheim")).toBe(hash);
  });

  it("enthaelt den Schluessel nicht", () => {
    const key = generateAdminKey();
    expect(hashAdminKey(key)).not.toContain(key);
  });
});

describe("isValidAdminKey (004/FR-006)", () => {
  const key = generateAdminKey();
  const hash = hashAdminKey(key);

  it("akzeptiert den passenden Schluessel", () => {
    expect(isValidAdminKey(key, hash)).toBe(true);
  });

  it("lehnt einen veraenderten Schluessel ab", () => {
    const changed = `${key.slice(0, -1)}${key.endsWith("A") ? "B" : "A"}`;
    expect(isValidAdminKey(changed, hash)).toBe(false);
  });

  it("lehnt ab, wenn die Abstimmung keinen Organisator hat", () => {
    expect(isValidAdminKey(key, null)).toBe(false);
  });

  it("lehnt einen fehlenden oder leeren Schluessel ab", () => {
    expect(isValidAdminKey(null, hash)).toBe(false);
    expect(isValidAdminKey("", hash)).toBe(false);
  });

  it("lehnt einen kaputten Hash ab, statt zu werfen", () => {
    expect(isValidAdminKey(key, "kein-hex")).toBe(false);
  });
});
