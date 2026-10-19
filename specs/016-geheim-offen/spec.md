# Feature Specification: Geheime oder offene Abstimmung

**Feature Branch**: direkt auf `main` (wie 006–015)
**Created**: 2026-10-19
**Status**: Ausgeliefert 2026-10-19 (Commit b6e38e5, Migration 0020 eingespielt, online geprüft)
**Input**: User description: "Baue an dem Projekt selber jetzt die Sache mit der Einstellung zur Auswahl der Abstimmung ein, ob sie geheim sein soll oder ob die Namen bei der Abstimmung für alle angezeigt werden, was sie abgestimmt haben." Hintergrund: Feldtest mit dem Veganen Stammtisch am 18.10.2026 – „Nächstes Feature soll sein, dass der Organisator der Abstimmung in den Einstellungen vor Beginn wählen kann, ob eine Abstimmung geheim ist, oder ob jeder sehen kann, für was er selber und die anderen abgestimmt haben."

## Mit dem Nutzer abgestimmt (2026-10-19)

- **Standard für neue Abstimmungen: offen.** Geheim muss der Organisator beim Erstellen bewusst wählen.
- **Bestehende Abstimmungen bleiben geheim** – dort wurde unter dieser Annahme abgestimmt.
- **Umstellen bis zur ersten Stimme**: beim Erstellen wählen und im Organisator-Bereich ändern, solange in der Abstimmung noch keine Stimme abgegeben ist. Danach ist die Einstellung fest, damit niemand nachträglich sichtbar wird.
- **Sichtbar sind die Namen** bei einer offenen Abstimmung **auf der Abstimmungsseite und in der Ergebnis-Mail** an den Organisator. Teilen-Text (WhatsApp) und KI-Zusammenfassung bleiben ohne Namen der Abstimmenden.
- **Die bekannte Lücke wird mitgeschlossen** (docs/organisator-rechte.md, „Stimmen über eine fremde Abstimmung“): `saveVotesAction` nimmt nur noch Vorschlags-IDs der eigenen Abstimmung an.

## Gesetzte Standards (dem Nutzer mitgeteilt)

- Zustimmungen zu Argumenten bleiben anonym (nur die Anzahl), auch bei offenen Abstimmungen – gewünscht war die Sichtbarkeit der Stimmen.
- Die Namen erscheinen so, wie die Person sie beim Abstimmen trug (gespeicherter Anzeigename der Stimme), durch den Wortfilter gefiltert, alphabetisch sortiert.
- Alle sehen vor dem Abstimmen, ob die Abstimmung offen oder geheim ist (Hinweis über der Liste und im Namensdialog).

## Anforderungen

- **FR-001**: Das Erstell-Formular bietet „Offen“ (vorausgewählt) und „Geheim“ an; gespeichert wird der gewählte Wert, ein fehlender oder unbekannter Wert ergibt „offen“.
- **FR-002**: Bei „offen“ zeigt die Abstimmungsseite unter jedem Vorschlag die Namen derer, die dafür gestimmt haben – für alle, die die Seite sehen dürfen (auch nach dem Ende).
- **FR-003**: Bei „geheim“ verlassen die Namen der Abstimmenden den Server nicht; angezeigt wird nur die Anzahl (wie bisher).
- **FR-004**: Über der Vorschlagsliste steht, ob die Abstimmung offen oder geheim ist; der Namensdialog nennt es vor der ersten Stimme.
- **FR-005**: Der Organisator kann die Einstellung im Organisator-Bereich ändern, solange die Abstimmung keine einzige Stimme hat; danach zeigt der Bereich die Einstellung nur noch an. Der Server prüft die Bedingung selbst (nicht nur die Oberfläche).
- **FR-006**: Die Ergebnis-Mail nennt bei offenen Abstimmungen je Vorschlag die Namen der Abstimmenden; bei geheimen nicht.
- **FR-007**: `saveVotesAction` übernimmt nur IDs von Vorschlägen dieser Abstimmung; fremde IDs werden ignoriert.
- **FR-008**: Datenschutzerklärung und Hinweise beim Erstellen erklären, dass bei offenen Abstimmungen Name und Stimme für alle mit dem Link sichtbar sind.

## Datenmodell

- `polls.vote_visibility text not null check in ('secret','open')`. Migration 0020 legt die Spalte mit `default 'secret'` an (bestehende Zeilen bleiben geheim) und setzt danach den Standard auf `'open'`.
- `votes.display_name` gibt es seit 001 – keine neue Personendatenspeicherung, nur eine neue Anzeige.

## Erfolgskriterien

- **SC-001**: Unit-Tests für die Regeln (Standard, Umstellbarkeit, Namen je Vorschlag, nur eigene IDs, Mail mit/ohne Namen) sind grün und schlagen ohne das Feature fehl.
- **SC-002**: Im Browser: neue Abstimmung offen → Namen sichtbar; geheim → keine Namen im HTML; Umstellen nach der ersten Stimme gesperrt.

## Out of Scope

- Namen im Teilen-Text und in der KI-Zusammenfassung.
- Anonyme Zustimmungen sichtbar machen.
- Nachträgliches Umstellen nach Stimmen.
