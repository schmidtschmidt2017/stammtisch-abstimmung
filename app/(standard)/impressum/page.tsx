import type { Metadata } from "next";
import Link from "next/link";

import { Card } from "@/components/ui/card";
import { TranslationNote } from "@/components/legal/parts";
import { getMessages } from "@/lib/i18n/messages";
import { getLocale } from "@/lib/i18n/server";
import { OPERATOR } from "@/lib/legal";

export async function generateMetadata(): Promise<Metadata> {
  return { title: getMessages(await getLocale()).meta.imprintTitle };
}

/**
 * 003/FR-003, FR-004: Anbieterkennzeichnung. 018: Texte in der Sprache des
 * Besuchers; die Angaben selbst bleiben unveraendert.
 */
export default async function ImpressumPage() {
  const locale = await getLocale();
  const t = getMessages(locale).legal;
  return (
    <Card className="space-y-4 break-words text-sm text-ink">
      <div>
        <p className="text-xs font-bold uppercase tracking-wide text-accent">{t.eyebrow}</p>
        <h1 className="mt-1 text-2xl font-bold">{t.imprint.title}</h1>
      </div>

      {locale !== "de" && <TranslationNote>{t.translationNote}</TranslationNote>}

      <section>
        <h2 className="font-bold">{t.imprint.provider}</h2>
        <address className="mt-1 not-italic">
          {OPERATOR.name}
          <br />
          {OPERATOR.street}
          <br />
          {OPERATOR.postalCodeCity}
        </address>
      </section>

      <section>
        <h2 className="font-bold">{t.imprint.contact}</h2>
        <p className="mt-1">
          {t.imprint.email}{" "}
          <a href={`mailto:${OPERATOR.email}`} className="break-all font-medium text-accent-strong underline">
            {OPERATOR.email}
          </a>
        </p>
      </section>

      <section>
        <h2 className="font-bold">{t.imprint.contentHeading}</h2>
        <p className="mt-1 text-inkmute">{t.imprint.contentText}</p>
      </section>

      <nav className="flex flex-wrap gap-x-4 gap-y-1 border-t border-rule pt-3">
        <Link href="/datenschutz" className="font-medium text-accent-strong underline">
          {t.imprint.privacyPolicy}
        </Link>
        <Link href="/" className="font-medium text-accent-strong underline">
          {t.backHome}
        </Link>
      </nav>
    </Card>
  );
}
