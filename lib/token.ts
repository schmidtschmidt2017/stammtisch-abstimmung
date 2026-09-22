/**
 * Erzeugt einen zufaelligen, nicht sequenziellen Token (FR-004).
 * `crypto.randomUUID()` liefert einen kryptographisch zufaelligen UUID v4.
 */
export function generateToken(): string {
  return crypto.randomUUID();
}
