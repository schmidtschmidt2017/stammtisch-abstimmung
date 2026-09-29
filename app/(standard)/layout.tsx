import { SiteHeader } from "@/components/site-header";

/** Alle Seiten ausser einer Abstimmung: Standard-Kopfzeile. */
export default function StandardLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="relative z-10 mx-auto max-w-2xl px-4 py-8">{children}</main>
    </>
  );
}
