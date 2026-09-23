/**
 * FR-001/FR-002: Titel muss 3-120 Zeichen (getrimmt) haben.
 */
export function isValidTitle(title: string): boolean {
  const trimmed = title.trim();
  return trimmed.length >= 3 && trimmed.length <= 120;
}

/**
 * FR-010: Optionstext darf nicht leer sein oder nur aus Leerzeichen bestehen.
 */
export function isValidOptionText(text: string): boolean {
  return text.trim().length > 0;
}

/**
 * Obergrenze fuer Anzeigenamen - haelt das Namens-Cookie klein (4-KB-Grenze)
 * und die Benachrichtigungs-Mail lesbar.
 */
export const MAX_DISPLAY_NAME_LENGTH = 60;
