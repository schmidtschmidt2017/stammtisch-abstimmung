import type { Metadata } from "next";

import { Card } from "@/components/ui/card";
import { CensorWordEditor } from "@/components/censor-word-editor";
import { loadCensorWords } from "@/lib/censor-words";
import { getRequestMessages } from "@/lib/i18n/server";
import { isOperator } from "@/lib/operator";
import { createClient } from "@/lib/supabase/server";

import { setGlobalWordAction } from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getRequestMessages()).meta.operatorTitle, robots: { index: false, follow: false } };
}

/** 008/US3: Betreiber-Seite fuer die Grundliste des Wortfilters. */
export default async function OperatorPage({
  searchParams,
}: {
  searchParams: Promise<{ zugang?: string }>;
}) {
  const { zugang } = await searchParams;
  const t = (await getRequestMessages()).operator;

  if (!(await isOperator())) {
    return (
      <Card>
        <h1 className="text-xl font-bold text-ink">{t.noAccess}</h1>
        <p className="mt-1 text-sm text-inkmute">
          {zugang === "ungueltig" ? t.invalidLink : t.onlyViaLink}
        </p>
      </Card>
    );
  }

  const supabase = await createClient();
  const words = await loadCensorWords(supabase, null);

  return (
    <Card>
      <p className="text-xs font-bold uppercase tracking-wide text-accent">{t.eyebrow}</p>
      <h1 className="mt-1 text-2xl font-bold text-ink">{t.heading}</h1>
      <div className="mt-4">
        <CensorWordEditor
          action={setGlobalWordAction}
          words={words.global}
          title={t.globalTitle(words.global.length)}
          hint={t.globalHint}
        />
      </div>
    </Card>
  );
}
