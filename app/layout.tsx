import type { Metadata } from "next";
import Image from "next/image";

import { LocaleProvider } from "@/components/i18n-provider";
import { LegalFooter } from "@/components/legal-footer";
import { getMessages } from "@/lib/i18n/messages";
import { getLocale } from "@/lib/i18n/server";

import "./globals.css";

// 018: Titel und Beschreibung in der Sprache des Besuchers.
export async function generateMetadata(): Promise<Metadata> {
  const t = getMessages(await getLocale()).meta;
  return { title: t.title, description: t.description };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  return (
    <html lang={locale}>
      <body className="relative min-h-screen w-full bg-frost font-sans text-ink antialiased">
        {/* Hintergrund in einem fixierten Container: next/image mit `fill`
            setzt selbst position:absolute, darum bleibt das Bild nur ueber
            den Wrapper beim Scrollen stehen. Kein overflow-hidden am body,
            sonst laesst sich die Seite nicht mehr scrollen. */}
        <div aria-hidden className="pointer-events-none fixed inset-0 z-0">
          <Image
            src="/images/hintergrund.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-black/10" />
        </div>

        {/* Kopfzeile und Inhalt kommen aus (standard)/layout bzw.
            poll/[token]/layout (012: eigene Kopfzeile je Abstimmung). */}
        <LocaleProvider locale={locale}>
          {children}

          <LegalFooter />
        </LocaleProvider>
      </body>
    </html>
  );
}
