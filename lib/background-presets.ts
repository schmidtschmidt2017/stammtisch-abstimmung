/**
 * 022: Vordefinierte Hintergrundbilder. Rein (ohne Server-Abhaengigkeiten),
 * damit Seite, Organisator-Bereich und Tests dieselbe Liste nutzen.
 *
 * Ohne Auswahl hat eine Abstimmung keinen Hintergrund (nur die Grundfarbe).
 * Ein eigenes hochgeladenes Bild hat Vorrang vor einem Motiv.
 */

export const BACKGROUND_PRESETS = ["abendrot", "wald", "lichter", "wellen"] as const;

export type BackgroundPreset = (typeof BACKGROUND_PRESETS)[number];

export function isBackgroundPreset(value: unknown): value is BackgroundPreset {
  return typeof value === "string" && (BACKGROUND_PRESETS as readonly string[]).includes(value);
}

/** Wert aus der Datenbank; alles Unbekannte = kein Motiv. */
export function readBackgroundPreset(value: unknown): BackgroundPreset | null {
  return isBackgroundPreset(value) ? value : null;
}

export function presetImageUrl(preset: BackgroundPreset): string {
  return `/images/hintergruende/${preset}.jpg`;
}

/** Was ist gerade gewaehlt: eigenes Bild, ein Motiv oder nichts. */
export type BackgroundChoice = "own" | "none" | BackgroundPreset;

export function backgroundChoice(uploadVersion: string | null, preset: BackgroundPreset | null): BackgroundChoice {
  if (uploadVersion) return "own";
  return preset ?? "none";
}

/** Adresse des Hintergrunds dieser Abstimmung oder null (keiner). */
export function backgroundUrl(
  pollToken: string,
  uploadVersion: string | null,
  preset: BackgroundPreset | null,
): string | null {
  if (uploadVersion) return `/poll/${pollToken}/hintergrund?v=${uploadVersion}`;
  return preset ? presetImageUrl(preset) : null;
}
