# Full dictionary entries — December 14, 2026

Expand the existing 713-entry dictionary from a short lesson gloss into a
search-and-select reference. Typing filters brief results. Selecting a Greek
entry opens definitions, grammar, etymology, principal parts where applicable,
usage notes, course examples where available, related words, lesson links, and
attributed full lexical references. The same behavior works from both dictionary
directions. Search text, result page and browser history are retained.

## Content and preservation

- Exactly 713 original consolidated keys; all 892 existing lesson vocabulary
  records and their lesson links are preserved.
- 213 verb entries have six labeled principal-part slots. Unused or unsupported
  selected parts remain blank, with explanations rather than invented forms.
  The reviewed βλέπω and γίγνομαι restrictions are retained. ὑλακτέω is restricted
  to its early present/imperfect use; the cited later aorist remains in the full
  historical reference. Middle/passive forms with active English senses and
  impersonal expressions receive individual notes.
- All entries have grammatical information, definitions, source attribution,
  and an etymology or an explicit uncertainty note. Existing course examples
  with aligned English are supplied for 667 entries; other entries retain their
  lesson links and full lexical references where available.
- Common-noun homonyms are distinguished from personal names, including Γρύλλος.
  Exact source spellings, ancient reference text, legitimate variants, iota
  subscripts, diaereses, and distinct entry keys such as τις/τίς are retained.
- Expanded records live in the new `dictionary_entries` table. Historical
  migrations, source lesson vocabulary, learner records, grading and course
  completion policy are unchanged.
- The browser receives brief summaries first and retrieves one full record on
  selection. Authoring extracts, private course material, database scripts and
  credentials are excluded from the public asset directory.

See `content/dictionary/README.md` for pinned sources, CC BY-SA attribution,
rebuilding, authoring selections and historical scope. LSJ and Wiktionary span
periods and genres beyond ordinary Classical Attic prose. Source uncertainty and
period labels remain visible. These checks validate coverage, content assembly,
storage, identity, rendering and selected linguistic decisions; they do **not**
certify independent contextual collation of every historical form or quotation
in the imported reference works.

## Validation

- All 713 records satisfy the full-entry contract and preserve the original key
  set. The pinned extracts and editorial selections reproduce `entries.json`.
- Migration/import tested on isolated Neon branch `br-misty-recipe-amz5c876`;
  every stored record is read back and compared. Vocabulary and lesson-link
  counts and hashes are unchanged. Re-import is idempotent.
- All 713 actual API detail responses compared with authored records. NFC/NFD
  input equivalence, exact identity, missing and invalid keys, and GET-only
  behavior pass.
- All 713 entry views rendered in Chrome from assembled assets and the verified
  API fixture; both dictionary directions, partial/accent-insensitive search,
  result selection, back navigation, pagination/history restoration, deep links,
  missing entries, retry behavior and keyboard Escape pass. Desktop, 390px and
  320px layouts pass without overflow or JavaScript errors. Desktop/mobile
  screenshots were visually inspected. No synthetic learner writes were made.
- Existing dictionary citation and vocabulary checks pass: 688 unique vocabulary
  cards across 48 lessons remain reading-attested. Focused Classical Attic
  regression checks pass, including preservation of all 2,000 Apology tokens.

## Release

The user explicitly requested the full dictionary update, commit, push and live
publication on December 14, 2026. Production import completed with all 713 records read back and protected vocabulary hashes unchanged. Commit `7ec45d66bf4421ba3c65326c4b7baee759287ad2` was pushed to main and published as Netlify deploy `6b20181fb656f2dd509fcb25` at 11:24 a.m. EST. Publication used the existing Git workflow.

`live-verification.json` confirms all 713 summaries, 22 complete public API responses, unchanged course glosses/lesson links, exact JS/CSS bytes and hosting-normalized HTML, and 404s for authoring extracts. `live-browser/results.json` confirms 12 live entry views, both directions, return/history navigation, errors/retry, and mobile widths without JavaScript errors or learner writes. The live mobile screenshot was visually inspected. `release.json` records the deploy identity. No release steps remain.
