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

        <header className="relative z-10 bg-accent py-4 shadow-md">
          <div className="mx-auto flex max-w-2xl flex-row items-center gap-3 px-4 text-on-accent">
            <span className="text-lg font-bold">Stammtisch-Abstimmung</span>
            <Image
              src="/images/logo.jpg"
              alt="Veganer Stammtisch Augsburg"
              width={64}
              height={64}
              className="size-16 rounded-md object-cover"
            />
          </div>
        </header>

        <main className="relative z-10 mx-auto max-w-2xl px-4 py-8">
          {children}
        </main>

        <LegalFooter />
      </body>
    </html>
  );
}
