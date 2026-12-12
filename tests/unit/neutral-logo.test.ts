/**
 * 023: neutrales Standard-Logo statt des Logos einer echten Gruppe.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { LOCALES } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";

const root = path.join(__dirname, "..", "..");
const PNG = [0x89, 0x50, 0x4e, 0x47];

describe("Neutrales Logo (023)", () => {
  it.each(["public/images/logo.png", "app/icon.png"])("liefert %s als PNG mit", (file) => {
    const bytes = readFileSync(path.join(root, file));
    expect([...bytes.subarray(0, 4)]).toEqual(PNG);
  });

  it("hat das alte Logo und Tab-Symbol entfernt", () => {
    expect(existsSync(path.join(root, "public/images/logo.jpg"))).toBe(false);
    expect(existsSync(path.join(root, "app/icon.jpg"))).toBe(false);
  });

  it("zeigt in der Kopfzeile das neue Logo", () => {
    const header = readFileSync(path.join(root, "components/site-header.tsx"), "utf8");
    expect(header).toContain('src="/images/logo.png"');
  });

  it.each(LOCALES)("nennt im Alt-Text auf %s keine echte Gruppe", (locale) => {
    const alt = getMessages(locale).header.logoAlt;
    expect(alt).not.toMatch(/Augsburg|Veganer Stammtisch/);
    expect(alt.length).toBeGreaterThan(0);
  });
});
