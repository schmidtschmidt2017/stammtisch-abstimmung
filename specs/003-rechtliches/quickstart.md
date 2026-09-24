# Quickstart: Rechtliches validieren

## Automatisierte Checks

```bash
npm test
npx tsc --noEmit && npx eslint app components lib tests
npx next build    # /impressum und /datenschutz erscheinen als ○ (Static)
```

## Szenario 1 — Erreichbarkeit (US1)

1. Startseite, eine Abstimmung ohne Namen, dieselbe mit Namen und `/poll/00000000-0000-0000-0000-000000000000` öffnen
2. **Erwartung**: überall am Seitenende „Impressum · Datenschutz“
3. „Impressum“ → Name, Anschrift, anklickbare E-Mail; Link zu Datenschutz und zur Startseite
4. „Datenschutz“ → alle Abschnitte laut [contracts/legal-pages.md](./contracts/legal-pages.md)
5. Bei 360px Breite: `document.documentElement.scrollWidth - innerWidth == 0` auf beiden Seiten
6. Rechtsseite in frischem Browser-Profil öffnen → `document.cookie` leer, keine Anfragen an fremde Domains

## Szenario 2 — Hinweise (US2)

1. Abstimmung ohne Namen öffnen → Hinweis unter dem Namensfeld mit Link „Datenschutz“ (`target=_blank`)
2. Startseite → Hinweis im Erstellen-Formular mit Link „Datenschutz“

## Szenario 3 — Löschung (US3)

Im SQL-Editor bzw. per Supabase-MCP:

1. Zwei Test-Abstimmungen anlegen, eine mit `created_at = now() - interval '7 months'` (mit Option, Stimme, Argument, Zustimmung), eine mit `now() - interval '5 months'`
2. `select public.delete_expired_polls();` → Rückgabe ≥ 1
3. **Erwartung**: die alte Abstimmung samt abhängiger Zeilen ist weg, die jüngere noch da; danach die jüngere Test-Abstimmung löschen
4. `select jobname, schedule, active from cron.job;` → `delete-expired-polls`, `15 3 * * *`, `true`
5. Als `anon` (REST) `rpc/delete_expired_polls` aufrufen → abgelehnt

## Szenario 4 — Region (US4)

1. Nach dem Deployment die Deployment-Details prüfen → Region `fra1`
2. Abstimmung erstellen, Namen eintragen, abstimmen, Argument schreiben (Test-Abstimmung, danach löschen) → alles funktioniert (SC-006)
