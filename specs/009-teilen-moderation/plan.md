# Implementation Plan: Teilen, Zusammenfassung, Moderation

**Branch**: `009-teilen-moderation` | **Date**: 2026-09-29 | **Spec**: [spec.md](./spec.md)

## Summary

- `lib/summary.ts` (rein): Rangfolge mit gleichen Plätzen bei Gleichstand, Text für Ergebnis/Zwischenstand
- Migration `0014_moderation.sql`: Tabelle `poll_blocks (poll_id, client_id, display_name)` mit Unique `(poll_id, client_id)`, RLS wie 0009; Delete-Policy für `options` (bisher keine)
- `getPoll`: `viewer.blocked`, je Option `isMine` und `canBlock` (Verfasser bekannt und nicht der Organisator selbst), je Argument `canBlock`; `blocks` (Name + Sperr-ID) nur für den Organisator; Zusammenfassungstext nur für den Organisator
- Neue Server Actions: `deleteOptionAction`, `blockAuthorAction({ kind, id })`, `unblockAction(blockId)` – nur Organisator; `deleteArgumentAction` erlaubt zusätzlich dem Organisator
- Alle schreibenden Actions prüfen die Sperre (`BLOCKED`)
- `PollStatusProvider` bekommt `blocked`; `useIsEnded()` → `useIsReadOnly()` (Ende oder Sperre)
- UI: `PollResultSummary` unter dem Endhinweis, `ShareSummary` im Organisator-Bereich, `BlockedList`, Lösch-/Blockier-Knöpfe an Vorschlägen und Argumenten (nur Organisator), Hervorhebung eigener Beiträge

Keine neuen Abhängigkeiten. Constitution: leeres Template, PASS.
