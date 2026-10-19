# Tasks: Geheime oder offene Abstimmung (016)

- [X] T001 Spec mit den abgestimmten Entscheidungen (spec.md)
- [X] T002 Test zuerst (rot): `tests/unit/vote-visibility.test.ts` – Standard offen, Datenbankwert, Umstellbarkeit, Namen je Vorschlag, nur eigene IDs, Mail mit/ohne Namen
- [X] T003 `lib/vote-visibility.ts` – reine Regeln; `lib/result-mail.ts` – Zeile „Gestimmt: …“
- [X] T004 Migration `0020_poll_vote_visibility.sql` (bestehende Abstimmungen geheim, Standard offen) – am 2026-10-19 per Supabase-MCP eingespielt, geprüft: 109 Abstimmungen geheim, Standard 'open'
- [X] T005 `createPoll` speichert die Wahl; Erstell-Formular mit „Offen“ (vorausgewählt) und „Geheim“
- [X] T006 `getPoll` liefert Namen nur bei offenen Abstimmungen; `setVoteVisibilityAction` (nur Organisator, nur ohne Stimmen)
- [X] T007 Lücke geschlossen: `saveVotesAction` übernimmt nur IDs der eigenen Abstimmung
- [X] T008 Oberfläche: Hinweis über der Liste, „Gestimmt: …“ je Vorschlag, Namensdialog, Organisator-Bereich „Offen oder geheim“
- [X] T009 Ergebnis-Mail mit Namen bei offenen Abstimmungen
- [X] T010 Datenschutzerklärung, Produkthandbuch, docs/organisator-rechte.md
- [X] T011 Prüfung: Typprüfung, Lint, 467 Unit-Tests grün; Browsertest am Build 16/16 (offen, geheim ohne Namen im HTML, Umstellen, fester Zustand nach der ersten Stimme, fremde ID nachweislich gesendet und ignoriert)
- [X] T012 Auslieferung: Push auf main (b6e38e5), CI grün, Vercel live; Online-Check: bestehende Abstimmung vom 18.10. zeigt „Geheime Abstimmung“ ohne Namen
- [X] T013 Hilfe-Index neu aufgebaut (4 Abschnitte geändert, 28 gesamt), `npm run hilfe:pruefen` 6/6 bestanden
