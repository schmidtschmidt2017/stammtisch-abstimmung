-- Wortfilter: Grundliste auf 80 Woerter erweitert (specs/008-wortfilter).
-- Wieder nur eindeutige Woerter, die nicht in harmlosen Woertern stecken
-- (bewusst nicht: "prick" wegen "prickeln", "spic" wegen "spice",
-- "rape" wegen "grape", "piss" wegen "Pissoir"/"Pissarro", "pussy" wegen "Pussycat", "schwanz" = Tier-Schwanz).

insert into censor_words (poll_id, word, normalized)
select null, w, lower(replace(replace(replace(replace(w, 'ß', 'ss'), 'ä', 'ae'), 'ö', 'oe'), 'ü', 'ue'))
from unnest(array[
  -- Deutsch
  'scheiß', 'dreckskerl', 'drecksack', 'dreckstück', 'mistkerl', 'mistgeburt',
  'miststück', 'kackbratze', 'pissnelke', 'sackgesicht', 'flittchen', 'nutte',
  'hure', 'zigeuner', 'judensau', 'untermensch', 'vollidiot', 'volltrottel',
  'hackfresse', 'titten', 'möse', 'behindi', 'vollpfosten', 'arschkriecher',
  'wichsgriffel', 'pissbirne', 'spacko',
  -- Englisch
  'dumbass', 'jackass', 'arsehole', 'douchebag', 'numbnuts', 'bollocks', 'bugger',
  'skank', 'tosser', 'knobhead', 'cocksucker', 'tranny', 'wetback', 'beaner'
]) as w
on conflict do nothing;
