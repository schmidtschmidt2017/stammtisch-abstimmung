/**
 * 022: Hintergrund waehlen - kein Bild als Standard, 4 Motive, eigenes Bild
 * hat Vorrang.
 */
import { readFileSync, statSync } from "node:fs";
import path from "node:path";

import {
  BACKGROUND_PRESETS,
  backgroundChoice,
  backgroundUrl,
  isBackgroundPreset,
  presetImageUrl,
  readBackgroundPreset,
} from "@/lib/background-presets";
import { getMessages } from "@/lib/i18n/messages";
import { LOCALES } from "@/lib/i18n/config";

const root = path.join(__dirname, "..", "..");

describe("Hintergrund-Motive (022)", () => {
  it("bietet genau 4 Motive an", () => {
    expect(BACKGROUND_PRESETS).toEqual(["abendrot", "wald", "lichter", "wellen"]);
  });

  it("erkennt nur bekannte Motive", () => {
    expect(isBackgroundPreset("wald")).toBe(true);
    expect(isBackgroundPreset("none")).toBe(false);
    expect(isBackgroundPreset("../x")).toBe(false);
    expect(readBackgroundPreset("lichter")).toBe("lichter");
    expect(readBackgroundPreset("unbekannt")).toBeNull();
    expect(readBackgroundPreset(null)).toBeNull();
  });

  it("zeigt ohne Wahl keinen Hintergrund", () => {
    expect(backgroundUrl("tok", null, null)).toBeNull();
    expect(backgroundChoice(null, null)).toBe("none");
  });

  it("zeigt das gewaehlte Motiv", () => {
    expect(backgroundUrl("tok", null, "wellen")).toBe("/images/hintergruende/wellen.jpg");
    expect(backgroundChoice(null, "wellen")).toBe("wellen");
  });

  it("gibt einem eigenen Bild Vorrang vor dem Motiv", () => {
    expect(backgroundUrl("tok", "123", "wald")).toBe("/poll/tok/hintergrund?v=123");
    expect(backgroundChoice("123", "wald")).toBe("own");
  });

  it.each(BACKGROUND_PRESETS)("liefert das Bild %s als kleines JPG mit", (preset) => {
    const file = path.join(root, "public", presetImageUrl(preset));
    const bytes = readFileSync(file);
    expect(bytes[0]).toBe(0xff);
    expect(bytes[1]).toBe(0xd8);
    expect(statSync(file).size).toBeLessThan(400_000);
  });

  it("erlaubt in der Datenbank genau dieselben Motive", () => {
    const sql = readFileSync(path.join(root, "supabase/migrations/0024_poll_background_preset.sql"), "utf8");
    for (const preset of BACKGROUND_PRESETS) {
      expect(sql).toContain(`'${preset}'`);
    }
  });

  it("hat kein Standard-Hintergrundbild mehr im Layout", () => {
    const layout = readFileSync(path.join(root, "app/layout.tsx"), "utf8");
    expect(layout).not.toContain("hintergrund.jpg");
  });

  it.each(LOCALES)("benennt alle Motive auf %s", (locale) => {
    const texts = getMessages(locale).images.hintergrund;
    expect(texts.none.length).toBeGreaterThan(0);
    for (const preset of BACKGROUND_PRESETS) {
      expect(texts.presets[preset].length).toBeGreaterThan(0);
    }
  });
});
