import type { Metadata } from "next";
import Link from "next/link";

import { Card } from "@/components/ui/card";
import { OPERATOR } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Impressum – Stammtisch-Abstimmung",
};

/**
 * 003/FR-003, FR-004: Anbieterkennzeichnung.
 */
export default function ImpressumPage() {
  return (
    <Card className="space-y-4 break-words text-sm text-ink">
      <div>
        <p className="text-xs font-bold uppercase tracking-wide text-accent">
          Rechtliches
        </p>
        <h1 className="mt-1 text-2xl font-bold">Impressum</h1>
      </div>

      <section>
        <h2 className="font-bold">Angaben gemäß § 5 DDG</h2>
        <address className="mt-1 not-italic">
          {OPERATOR.name}
          <br />
          {OPERATOR.street}
          <br />
          {OPERATOR.postalCodeCity}
        </address>
      </section>

      <section>
        <h2 className="font-bold">Kontakt</h2>
        <p className="mt-1">
          E-Mail:{" "}
          <a
            href={`mailto:${OPERATOR.email}`}
            className="break-all font-medium text-accent-strong underline"
          >
            {OPERATOR.email}
          </a>
        </p>
      </section>

      <section>
        <h2 className="font-bold">Inhalte der Abstimmungen</h2>
        <p className="mt-1 text-inkmute">
          Die Inhalte der Abstimmungen (Titel, Optionen, Argumente) stammen von
          den jeweiligen Teilnehmenden. Hinweise auf rechtswidrige Inhalte
          bitte an die oben genannte E-Mail-Adresse.
        </p>
      </section>

      <nav className="flex flex-wrap gap-x-4 gap-y-1 border-t border-rule pt-3">
        <Link href="/datenschutz" className="font-medium text-accent-strong underline">
          Datenschutzerklärung
        </Link>
        <Link href="/" className="font-medium text-accent-strong underline">
          ← Zur Startseite
        </Link>
      </nav>
    </Card>
  );
}
