# Expanded course dictionary

All 713 pre-existing consolidated dictionary keys are retained. The source-backed
records in `entries.json` contain definitions, grammatical descriptions, etymology,
usage/construction notes, selected principal parts for 213 verb entries, related
course words, and attributed lexical references. 667 records also include an
unchanged course reading paragraph and its aligned English translation.

Course examples are no longer displayed in dictionary entries, at the user’s
request. The existing source records are retained as historical authoring data.
The old selector could match an auxiliary from a multiword inflection rather
than the target word; these associations must receive fresh contextual review
before any future reuse.

The 892 underlying lesson vocabulary rows, their IDs, their lesson links, their
short contextual glosses, and every learner record remain independent of these
entries. Reading-form entries such as λέγει remain searchable and explicitly link
to their lexical family. Accents, iota subscripts and diaereses remain part of
exact entry identity. Accent-insensitive matching is only a search convenience.

## Sources and license

- Liddell–Scott–Jones, *A Greek-English Lexicon*, Perseus/Tufts digital text edited
  by Helma Dik for Logeion: <https://github.com/helmadik/LSJLogeion>.
- English Wiktionary contributors, Ancient Greek entries, extracted by Kaikki /
  Wiktextract from the October 1, 2026 dump:
  <https://kaikki.org/dictionary/Ancient%20Greek/index.html>.
- Explicit editorial explanations, source-form selections and named-reference
  citations are retained in `editorial-overrides.json`.

`source-summary.json` pins the LSJ commit, upstream Wiktionary extraction hash,
credits and lesson mapping. `source-records.json.gz` contains the actual selected
source material used by the builder, including original table context and the
complete relevant LSJ text. The upstream data and adaptations of its lexical
definitions, etymologies and grammar are licensed under **CC BY-SA 4.0**:
<https://creativecommons.org/licenses/by-sa/4.0/>. Changes include normalization of
quantity marks, selection/reordering for learner display, editorial explanation,
and explicitly documented lexical-family links. Existing course examples retain
their existing course rights; no new license is asserted over them.

Full references are historical lexical evidence, spanning periods and genres
beyond the course's Classical Attic production standard. Their period, voice,
genre and uncertainty qualifiers are preserved. Source quotations are displayed
as lexical reference text, not newly certified quotations collated against a
Greek edition. Reconstructed etymologies retain source qualifications. Uncertain
proper-name derivations are acknowledged instead of invented.

The principal-part tables combine explicit editorial selections with the
source's conjugation data. Middle/passive shapes are labeled by form and explained
where their English sense is active. Missing selected parts are shown as dashes,
not manufactured from spelling. Restricted paradigms and known later forms have
individual notes. These data and interface checks do not constitute a new
independent linguistic collation of every form or quotation in the full LSJ.

## Rebuild and release

Run `node scripts/build-dictionary-entries.mjs` to rebuild from the pinned extracts,
editorial selections, and the current authoritative `lesson-data.js` reading
context. Review `coverage.json` and `entries.json`; run
`node scripts/verify-dictionary-entries.mjs`.

The site build publishes only the interface. These authoring files are not
copied to `dist`; the runtime retrieves records from `dictionary_entries`.
`scripts/release-dictionary.mjs` is read-only by default. Its explicit `--apply`
mode uses migration 0053 and a single parameterized transaction, validates all
713 exact live keys, reads back every record, rejects an unrelated existing
revision, and verifies that vocabulary and lesson links have not changed.

Production release was explicitly requested by the user on December 14, 2026.
Test the migration/import on the isolated review branch before applying it to
the production database and publishing through the existing main-branch Git
workflow. See `docs/reports/dictionary-expansion-2026-12-14/` for receipts.
