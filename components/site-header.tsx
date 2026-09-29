import Image from "next/image";

import { DEFAULT_SITE_TITLE } from "@/lib/branding";

/**
 * Kopfzeile: Ueberschrift genau in der Mitte, Logo rechts (012/FR-004).
 * Ohne eigene Werte der Standard "Stammtisch-Abstimmung" mit Stammtisch-Logo.
 */
export function SiteHeader({
  title = DEFAULT_SITE_TITLE,
  logoUrl = null,
}: {
  title?: string;
  logoUrl?: string | null;
}) {
  return (
    <header className="relative z-10 bg-accent py-4 shadow-md">
      {/* Gleich breite Randspalten halten den Titel in der Mitte. */}
      <div className="mx-auto grid max-w-2xl grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 text-on-accent">
        <span className="col-start-2 min-w-0 break-words text-center text-lg font-bold">{title}</span>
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
            alt="Veganer Stammtisch Augsburg"
            width={64}
            height={64}
            className="size-12 justify-self-end rounded-md object-cover sm:size-16"
          />
        )}
      </div>
    </header>
  );
}
