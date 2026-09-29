import Link from "next/link";

import { Card } from "@/components/ui/card";
import { SiteHeader } from "@/components/site-header";

/** Unbekannte Adresse: Standard-Kopfzeile wie auf allen anderen Seiten. */
export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main className="relative z-10 mx-auto max-w-2xl px-4 py-8">
        <Card>
          <h1 className="text-xl font-bold text-ink">Seite nicht gefunden</h1>
          <p className="mt-1 text-sm text-inkmute">
            <Link href="/" className="underline hover:text-ink">
              Neue Abstimmung erstellen
            </Link>
          </p>
        </Card>
      </main>
    </>
  );
}
