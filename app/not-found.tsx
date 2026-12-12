import Link from "next/link";

import { Card } from "@/components/ui/card";
import { SiteHeader } from "@/components/site-header";
import { getRequestMessages } from "@/lib/i18n/server";

/** Unbekannte Adresse: Standard-Kopfzeile wie auf allen anderen Seiten. */
export default async function NotFound() {
  const t = (await getRequestMessages()).notFound;
  return (
    <>
      <SiteHeader />
      <main className="relative z-10 mx-auto max-w-2xl px-4 py-8">
        <Card>
          <h1 className="text-xl font-bold text-ink">{t.title}</h1>
          <p className="mt-1 text-sm text-inkmute">
            <Link href="/" className="underline hover:text-ink">
              {t.createPoll}
            </Link>
          </p>
        </Card>
      </main>
    </>
  );
}
