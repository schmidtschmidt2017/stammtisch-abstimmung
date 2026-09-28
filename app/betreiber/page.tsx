import type { Metadata } from "next";

import { Card } from "@/components/ui/card";
import { CensorWordEditor } from "@/components/censor-word-editor";
import { loadCensorWords } from "@/lib/censor-words";
import { isOperator } from "@/lib/operator";
import { createClient } from "@/lib/supabase/server";

import { setGlobalWordAction } from "./actions";

export const metadata: Metadata = {
  title: "Betreiber",
  robots: { index: false, follow: false },
};

/** 008/US3: Betreiber-Seite fuer die Grundliste des Wortfilters. */
export default async function OperatorPage({
  searchParams,
}: {
  searchParams: Promise<{ zugang?: string }>;
}) {
  const { zugang } = await searchParams;

  if (!(await isOperator())) {
    return (
      <Card>
        <h1 className="text-xl font-bold text-ink">Kein Zugang</h1>
        <p className="mt-1 text-sm text-inkmute">
          {zugang === "ungueltig"
            ? "Dieser Betreiber-Link ist ungültig."
            : "Diese Seite ist nur über den Betreiber-Link erreichbar."}
        </p>
      </Card>
    );
  }

  const supabase = await createClient();
  const words = await loadCensorWords(supabase, null);

  return (
    <Card>
      <p className="text-xs font-bold uppercase tracking-wide text-accent">Betreiber</p>
      <h1 className="mt-1 text-2xl font-bold text-ink">Wortfilter</h1>
      <div className="mt-4">
        <CensorWordEditor
          action={setGlobalWordAction}
          words={words.global}
          title={`Grundliste für alle Abstimmungen (${words.global.length})`}
          hint="Diese Wörter werden in allen Abstimmungen mit Sternchen angezeigt, auch in Wortteilen. Zum Entfernen auf ein Wort tippen. Nur eindeutige Wörter eintragen – z. B. „arsch“ würde auch „Barsch“ treffen."
        />
      </div>
    </Card>
  );
}
