# Design Reference: Lovable-Prototyp "Veganer Stammtisch Augsburg"

Quelle: https://veganerstammtisch.lovable.app/ab/abvw8-z2p7dh (eigener Lovable-Prototyp des Nutzers, zeigt exakt den in [specs/001-tricider-kern-flow](specs/001-tricider-kern-flow/spec.md) spezifizierten Kern-Flow: Anzeigename setzen → Optionen sehen → abstimmen → Ranking).

Dieses Dokument hält die visuellen Design-Entscheidungen fest, die für die spätere Next.js/shadcn-Umsetzung übernommen werden sollen.

## Assets

- [public/images/hintergruende/](public/images/hintergruende/) — 4 wählbare Hintergrund-Motive (1920×1200, berechnet, keine Fotos); ohne Wahl kein Hintergrundbild (Feature 022)
- [public/images/logo.png](public/images/logo.png) — neutrales Logo: runder Tisch von oben mit 6 Plätzen und Haken (512×512 PNG, berechnet; Tab-Symbol `app/icon.png`, Feature 023)

## Layout-Prinzip

- Hintergrundbild ist **fixed & vollflächig** (`position: fixed; inset: 0; object-fit: cover`), bleibt beim Scrollen stehen
- Darüber liegt ein leicht abgedunkelter Overlay (`bg-ink/10` → schwarz bei 10 % Deckkraft), damit der Content lesbar bleibt
- Der eigentliche Inhalt sitzt in einer **weißen Karte** (`bg-paper`, `rounded-lg`, `shadow-lg`) zentriert auf der Seite, mit Padding
- Header: durchgehender Balken in der Akzentfarbe (Olivgrün) mit Logo + Titel
- Formular-/Options-Blöcke: dezent hellgrüner Hintergrund (`bg-soft`) mit dünnem Rahmen (`ring-1 ring-rule`)
- Fortschrittsbalken fürs Ranking: hellgraue/grüne Schiene (`bg-rule`), gefüllt in Akzentfarbe (`bg-accent`)

## Farb-Tokens (OKLCH, direkt aus dem Prototyp extrahiert)

Tailwind v4 unterstützt `oklch()` nativ — diese Werte können 1:1 in die Tailwind-Theme-Konfiguration bzw. CSS-Custom-Properties übernommen werden.

| Token | Wert (OKLCH) | Verwendung |
|---|---|---|
| `--color-frost` | `oklch(95% .02 109)` | Seitenhintergrund (unter dem Foto, sichtbar an Rändern) |
| `--color-paper` | `oklch(100% 0 0)` | Karten-/Formular-Hintergrund (Weiß) |
| `--color-soft` | `oklch(97% .018 119)` | Hintergrund für Options-/Eingabe-Blöcke (sehr helles Grün) |
| `--color-rule` | `oklch(90% .045 119)` | Rahmen, Trennlinien, Fortschrittsbalken-Schiene |
| `--accent` / `--primary` | `oklch(66% .11 111)` | Header, Buttons, aktive Fortschrittsbalken (Olivgrün) |
| `--color-accent-strong` | `oklch(55% .11 111)` | Hover-Zustand der Akzentfarbe |
| `--color-on-accent` | `oklch(100% 0 0)` | Text/Icons auf Akzentfarbe (Weiß) |
| `--color-ink` | `oklch(25% .018 96)` | Haupttextfarbe (dunkles Braun-Grau) |
| `--color-inkmute` | `oklch(49% .025 103)` | Sekundärtext (z. B. Platzhalter, Hinweistexte) |
| `--radius` | `.625rem` | Standard-Eckenradius für Karten/Buttons |

## Typografie

- `font-sans`: `"Segoe UI", Roboto, Helvetica, Arial, sans-serif` (Systemschrift, kein Web-Font-Ladevorgang nötig)

## Übernahme in dieses Projekt

- Next.js + Tailwind + shadcn (siehe [TECH_STACK.md](TECH_STACK.md)) können diese Tokens direkt als CSS-Variablen in `globals.css` bzw. als `theme.extend.colors` in der Tailwind-Konfiguration übernehmen
- Kein Standard-Hintergrundbild mehr (Feature 022): die Seite zeigt `--color-frost`; ein Motiv oder eigenes Bild wählt der Organisator je Abstimmung.
- Logo (`public/images/logo.png`) im Header analog zur Detailansicht des Prototyps
- Diese Design-Entscheidungen betreffen ausschließlich das **Aussehen (UI)**; die funktionale Spezifikation bleibt [specs/001-tricider-kern-flow/spec.md](specs/001-tricider-kern-flow/spec.md), die bewusst technologie-/design-agnostisch gehalten ist
