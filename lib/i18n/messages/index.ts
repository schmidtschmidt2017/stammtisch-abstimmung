import type { Locale } from "@/lib/i18n/config";

import { de, type Messages } from "./de";
import { en } from "./en";
import { es } from "./es";
import { fr } from "./fr";

/**
 * 018: alle Woerterbuecher (specs/018-sprachumschaltung). Auch im Browser
 * geladen - die Texte sind klein, und so laesst sich ohne Neuladen von
 * Server-Daten umschalten.
 */
export const MESSAGES: Record<Locale, Messages> = { de, en, es, fr };

export function getMessages(locale: Locale): Messages {
  return MESSAGES[locale];
}

export type { Messages };
