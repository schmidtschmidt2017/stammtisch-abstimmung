# Implementation Plan: Wortfilter

**Branch**: `008-wortfilter` | **Date**: 2026-09-28 | **Spec**: [spec.md](./spec.md)

## Summary

Tabelle `censor_words` (`poll_id null` = Grundliste, sonst Ergänzung einer Abstimmung), per Migration mit einer Grundliste befüllt. `lib/censor.ts` baut aus den Wörtern einen Filter: je Wort ein Muster mit Varianten (ß↔ss, ä↔ae …), Groß-/Kleinschreibung egal, längere Wörter zuerst, Treffer → gleich viele Sternchen. `getPoll` lädt die geltenden Wörter und filtert alle Texte serverseitig; `addArgumentAction` gibt den gefilterten Text zurück; die Ergebnis-Mail filtert ebenso. Organisator-Aktionen zum Ergänzen/Entfernen; Betreiber-Seite `/betreiber` mit Zugang über `/betreiber/zugang/{key}` (Cookie `operator_key`, Vergleich mit `OPERATOR_KEY` aus der Umgebung).

## Technical Context

Next.js 16 / React 19 / Supabase, keine neuen Abhängigkeiten. Migration `0012_censor_words.sql` (Tabelle, Unique-Index auf `(coalesce(poll_id, nil), normalized)`, RLS-Policies wie 0009, Seed). Neue Umgebungsvariable `OPERATOR_KEY` (Vercel sensitive, `.env.local`).

## Constitution Check

Leeres Template. PASS.

## Project Structure

```text
supabase/migrations/0012_censor_words.sql
lib/censor.ts                 rein: normalizeWord, validateWord, createCensor
lib/censor-words.ts           Server: loadCensorWords(supabase, pollId)
lib/operator.ts               Betreiber-Zugang (Cookie, Vergleich)
app/poll/[token]/actions.ts   getPoll filtert + liefert Liste; add/removePollWordAction
app/poll/[token]/argument-actions.ts   gefilterter Rückgabetext
lib/result-mail-send.ts       Mail filtern
app/betreiber/page.tsx, app/betreiber/actions.ts, app/betreiber/zugang/[key]/route.ts
components/censor-words-list.tsx, components/poll-words-form.tsx, components/operator-words-form.tsx
tests/unit/censor.test.ts
```
