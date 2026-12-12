"use client";

import { useMessages } from "@/components/i18n-provider";

/**
 * 003/FR-016: Link zur Datenschutzerklaerung aus Formular-Hinweisen - in
 * neuem Tab, damit eingegebene Daten erhalten bleiben.
 */
export function PrivacyLink() {
  const t = useMessages().footer;
  return (
    <a
      href="/datenschutz"
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-accent-strong underline hover:text-ink"
    >
      {t.privacy}
    </a>
  );
}
