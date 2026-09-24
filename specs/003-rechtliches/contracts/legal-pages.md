# Contracts: Rechtsseiten und Hinweise (UI)

## Routen

| Route | Inhalt | Rendering | Cookies |
|---|---|---|---|
| `/impressum` | Anbieterkennzeichnung (FR-003/FR-004) | statisch | keine (FR-022) |
| `/datenschutz` | Datenschutzerklärung (FR-005–FR-013) | statisch | keine (FR-022) |

Beide Seiten: `<title>` „Impressum – Stammtisch-Abstimmung“ bzw. „Datenschutz – Stammtisch-Abstimmung“; Link „← Zur Startseite“; Link zur jeweils anderen Seite (US1/AC4).

## Footer (Root-Layout, jede Seite – FR-001)

```
Impressum · Datenschutz
```

Normale Links (gleicher Tab), zentriert unter `main`, ausreichend Tippfläche (≥ 32px Höhe).

## Hinweis Namensabfrage (FR-014)

> Dein Name wird gespeichert und ist für alle mit dem Link sichtbar. Der Betreiber erhält eine E-Mail mit deinem Namen und der Uhrzeit. Ein Spitzname ist möglich. [Datenschutz]

## Hinweis Abstimmung erstellen (FR-015)

> Titel, Optionen und dein Name werden gespeichert und sind für alle mit dem Link sichtbar. Die Abstimmung wird nach 6 Monaten automatisch gelöscht. [Datenschutz]

Links in beiden Hinweisen: `target="_blank" rel="noopener noreferrer"` (FR-016).

## Gliederung Datenschutzerklärung

1. Verantwortlicher
2. Überblick (keine Registrierung, kein Tracking, keine externen Schriften, keine Werbung)
3. Aufruf der Website (Hosting, Zugriffsdaten)
4. Cookies (Tabelle: Name, Inhalt, Zweck, Laufzeit; technisch notwendig)
5. Teilnahme an Abstimmungen (Name, Inhalte, Stimmen, Zustimmungen; wer sieht was)
6. E-Mail-Benachrichtigung an den Betreiber
7. Empfänger und Drittländer (Vercel, Supabase, Resend)
8. Speicherdauer
9. Pflicht zur Bereitstellung, keine automatisierte Entscheidung
10. Deine Rechte (inkl. Widerspruch, wie ohne Konto ausüben)
11. Beschwerderecht (BayLDA)
12. Stand
