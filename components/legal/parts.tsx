import type { ReactNode } from "react";

/* Gemeinsame Bausteine der Rechtsseiten (003, 018). Ohne Hooks: die deutsche
   Datenschutzerklaerung wird auch vom Hilfe-Index-Skript gerendert. */

export const legalLinkClass = "font-medium text-accent-strong underline";

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-base font-bold">{title}</h2>
      {children}
    </section>
  );
}

/** 018/FR-010: Uebersetzungen sind nur zur Information. */
export function TranslationNote({ children }: { children: ReactNode }) {
  return (
    <p role="note" className="rounded-md bg-soft p-3 text-xs text-inkmute ring-1 ring-rule">
      {children}
    </p>
  );
}
