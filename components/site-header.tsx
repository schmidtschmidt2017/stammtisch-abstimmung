"use client";

import Image from "next/image";

import { useMessages } from "@/components/i18n-provider";
import { LanguageSwitcher } from "@/components/language-switcher";

/**
 * Kopfzeile: Ueberschrift genau in der Mitte, Logo rechts (012/FR-004),
 * Sprachumschalter links (018/FR-001). Ohne eigenen Titel der Standard der
 * gewaehlten Sprache mit Stammtisch-Logo.
 */
export function SiteHeader({
  title,
  logoUrl = null,
}: {
  title?: string;
  logoUrl?: string | null;
}) {
  const t = useMessages().header;
  return (
    <header className="relative z-10 bg-accent py-4 shadow-md">
      {/* Gleich breite Randspalten halten den Titel in der Mitte. */}
      <div className="mx-auto grid max-w-2xl grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 text-on-accent">
        <LanguageSwitcher />
        <span className="min-w-0 break-words text-center text-lg font-bold">{title ?? t.defaultTitle}</span>
        {logoUrl ? (
          // Eigenes Logo kommt aus der Datenbank - ohne Bildoptimierung.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logoUrl}
            alt="Logo"
            data-poll-logo
            className="size-12 justify-self-end rounded-md object-cover sm:size-16"
          />
        ) : (
          <Image
            src="/images/logo.jpg"
            alt={t.logoAlt}
            width={64}
            height={64}
            className="size-12 justify-self-end rounded-md object-cover sm:size-16"
          />
        )}
      </div>
    </header>
  );
}
