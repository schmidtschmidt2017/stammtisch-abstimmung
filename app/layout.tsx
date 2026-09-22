import type { Metadata } from "next";
import Image from "next/image";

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
      <body className="relative min-h-screen w-full overflow-hidden bg-frost font-sans text-ink antialiased">
        <Image
          src="/images/hintergrund.jpg"
          alt=""
          fill
          priority
          className="fixed inset-0 size-full object-cover"
        />
        <div className="fixed inset-0 bg-ink/10" />

        <header className="relative z-10 bg-accent py-4 shadow-md">
          <div className="mx-auto flex max-w-2xl flex-row items-center gap-3 px-4 text-on-accent">
            <Image
              src="/images/logo.jpg"
              alt="Veganer Stammtisch Augsburg"
              width={64}
              height={64}
              className="size-16 rounded-md object-cover"
            />
            <span className="text-lg font-bold">Stammtisch-Abstimmung</span>
          </div>
        </header>

        <main className="relative z-10 mx-auto max-w-2xl px-4 py-8">
          {children}
        </main>
      </body>
    </html>
  );
}
