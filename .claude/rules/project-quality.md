# Project quality rule

- **Every feature requires a test.** Jede neue Funktion braucht mindestens einen automatischen Test in `tests/unit/` (Jest), der ohne das Feature fehlschlägt. Ein Feature gilt erst als fertig, wenn `npm test` grün ist.
