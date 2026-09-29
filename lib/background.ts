/**
 * Eigenes Hintergrundbild (specs/011-hintergrundbild). Rein: erkennt echte
 * JPG/PNG/WebP-Dateien am Dateikopf (FR-002), nicht an Endung oder Angabe
 * des Browsers.
 */

export const MAX_BACKGROUND_BYTES = 1_000_000;
/** Laengste Seite nach dem Verkleinern im Browser. */
export const MAX_BACKGROUND_EDGE = 1920;

export type BackgroundMime = "image/jpeg" | "image/png" | "image/webp";

export function detectImageType(bytes: Uint8Array): BackgroundMime | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 8 &&
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((value, index) => bytes[index] === value)
  ) {
    return "image/png";
  }
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

export type BackgroundError = "NOT_AN_IMAGE" | "TOO_LARGE" | "EMPTY";

export function validateBackground(bytes: Uint8Array): { mime: BackgroundMime } | { error: BackgroundError } {
  if (bytes.length === 0) return { error: "EMPTY" };
  if (bytes.length > MAX_BACKGROUND_BYTES) return { error: "TOO_LARGE" };
  const mime = detectImageType(bytes);
  return mime ? { mime } : { error: "NOT_AN_IMAGE" };
}
