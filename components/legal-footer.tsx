import Link from "next/link";

/**
 * 003/FR-001: Impressum und Datenschutz auf jeder Seite erreichbar.
 */
export function LegalFooter() {
  return (
    <footer className="relative z-10 mx-auto max-w-2xl px-4 pb-8">
      <nav
        aria-label="Rechtliches"
        className="flex items-center justify-center gap-1 rounded-md bg-white/90 text-sm text-inkmute shadow-sm"
      >
        <Link href="/impressum" className="px-3 py-2 hover:text-ink hover:underline">
          Impressum
        </Link>
        <span aria-hidden>·</span>
        <Link href="/datenschutz" className="px-3 py-2 hover:text-ink hover:underline">
          Datenschutz
        </Link>
      </nav>
    </footer>
  );
}
