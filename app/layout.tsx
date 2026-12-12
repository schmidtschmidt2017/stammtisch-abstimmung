import type { Metadata } from "next";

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
        {/* 022: kein Standard-Hintergrundbild mehr. Ein Motiv oder eigenes
            Bild waehlt der Organisator je Abstimmung (PollBackground). */}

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
