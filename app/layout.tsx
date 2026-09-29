import type { Metadata } from "next";
import Image from "next/image";

import { LegalFooter } from "@/components/legal-footer";

import "./globals.css";

export const metadata: Metadata = {
  title: "Stammtisch-Abstimmung",
  description: "Abstimmung ohne Login – Termin und Ort gemeinsam festlegen.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="de">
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
        {children}

        <LegalFooter />
      </body>
    </html>
  );
}
