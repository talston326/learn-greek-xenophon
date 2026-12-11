> Released to [production](release/production/README.md), serving commit `b3d14c4c6ca11ae8d33c5048c3d646c1c67f8fe5`. Earlier preparation and review artifacts remain historical evidence.

# Classical Attic corrections and contextual review

December 10, 2026 · Local review release · **No production deployment or database writes performed**

All thirty confirmed findings A01–A30 have been addressed through the audit's five proposed batches. The previously unfinished textual contextual review is complete for the active material available in this workspace and the published content snapshots. U01 is resolved in favor of retaining the legitimate construction. U02, U03 and R04 now have evidenced editorial replacements in the [updated release for review](release/attic-alternatives/review.md). Audio pronunciation remains inaccessible to this environment. **This report therefore does not certify the entire course as verified.**

The complete reviewable changes are in the working files, [release patch](release/corrections.patch), [release instructions](release/README.md), [correction log](correction-log.csv), and [coverage matrix](coverage.csv). The original audit remains unchanged as historical evidence.

## Batch 1 — Core data and acceptance

A01, A07, A09 and A29 are corrected. Composed φυλάττω forms, τίθημι's τέθειμαι, and reading-form identity are synchronized across their active sources. κοινή is no longer mistaken for κοινῇ. The required adverb is introduced where it actually appears in Lesson 48; valid supplemental Lesson 44 practice is retained.

The shared grading instructions now require Classical Attic prose with Xenophon as principal model and explicitly accept accurate alternative Attic expressions. Ordinary accents remain tolerated under the existing policy, while rough breathing remains required. No grading function, threshold, points allocation or completion revision was changed. New content/rubric hashes prevent obsolete translation checks from being reused as fresh evaluations; previous checks, submissions, attempts and grades remain stored and usable as historical records. This needs the additive schema migration before the updated function is deployed.

## Batch 2 — Course prose and reference period

A02–A06 and A12–A16 are corrected. These cover Δημήτηρ, restricted principal parts of γίγνομαι and βλέπω, the answering aorist ἀπεκρίναντο, the Lesson 34 attention wording, κελεύω with the accusative, personal listening constructions, δεῖ with an accusative infinitive subject, δέομαι with the genitive, and the active question about proposals benefiting someone.

These are scoped decisions. The period notes do not declare every later or dialectal form impossible Greek. The switch from προσοχή to προσέχω is a conservative production choice under this course's Classical target. Accusative reporting/hearsay constructions with ἀκούω, authentic ancient variants, and legitimate principal parts such as γεγένημαι remain intact. The distinction between genitive direct hearing and accusative report is supported by [Smyth §§2112, 2145](https://services.perseids.org/sg/body.1_div1.4_div2.22.html).

Twenty-three published reading/gloss/English additions were reconciled into older local authoring sources before preparing corrections. The release preserves those later additions, including the extra Lesson 43 paragraph material and the Lesson 45 level-appropriate ἔγραψαν. It does not overwrite them with stale local passages.

## Batch 3 — Lexical and orthographic teaching

A08, A10–A11, A17–A21, A23–A24 and A30 are corrected. Changes include Delphi's masculine plural article, nine contextual reading-form translations, adverb classification, Πρόξενος, the antepenult explanation, πέπεισμαι, singular ἰδὲ while retaining plural ἴδετε, connected grave accents, the uniquely answerable παιδεία question, and removal of false shared-root claims and overlapping motion distractors.

Broad dictionary glosses remain distinct from translations of inflected forms. Deliberately wrong choices remain where they are diagnostically useful and correctly keyed. The overlap filter selects a few additional valid distractors in affected Lesson 11 questions and reused copies; those choices have been reviewed, and original IDs and correct-answer positions are preserved.

## Batch 4 — Apology and quotations

A22 and A25–A28 are corrected. The home quotation now includes the governing clause of *Memorabilia* 4.2.25 as accessible HTML, with a checked English translation. αὑτοῦ is preserved. The obsolete bitmap remains historical artwork; its reuse in the course introduction's old dashboard illustration was removed. The illustration is replaced by a direct dashboard link.

All 34 Apology English section translations, all 2,000 word annotations, study phrase groups and linked references were reviewed. All 2,000 ancient Greek word surfaces remain unchanged. In §§2–34, 425 word records have final gloss, lemma or morphology changes, including all 33 imported perfect labels; five section translations changed. The [final annotation diff](apology-annotation-final-diff.json) separates these final results from the chronological editing log. It includes necessary wrong-sense and parsing corrections as well as optional clearer English glosses; it does not count every expansion of a valid short gloss as a linguistic error.

The 1,933 continuation word notes and related links now identify reviewed study phrases. They replace misleading automatic nearest-word dependency claims. This is deliberately a contextual phrase aid, **not a full syntactic dependency analysis**. Section 1 retains its specific syntax notes, with self-links removed. The reader's help and attribution text reflect that distinction.

The authentic Lesson 4 *On Horsemanship* 6.13 excerpt matches the Marchant text and is retained. The Lesson 5 speech fragment is checked against Diogenes Laertius 2.48; the course narrative remains an adaptation of a later anecdote. See [quotation checks](quotation-checks.json), including the [Greek edition of Horsemanship](https://github.com/PerseusDL/canonical-greekLit/blob/master/data/tlg0032/tlg013/tlg0032.tlg013.perseus-grc2.xml).

## Batch 5 — Remaining contextual review and research

The contextual review covered the complete source rows and generator templates, including prompts, every choice, keys, accepted alternatives, hints, distinct feedback and card backs. Reused instances are mapped in [review-corpus.json](review-corpus.json); a successful build or search was not used as a substitute for reading them in context.

| Active material | Coverage |
|---|---:|
| Main lessons and teaching material | 48 lessons |
| Root assessment occurrences | 6,838; 5,426 distinct review units |
| Root flashcard occurrences | 1,568; 1,497 distinct review units |
| Reading glosses | 1,927 |
| Supplemental assessment/model occurrences in extracted banks | 1,146; 1,126 distinct units, with reuse across categories |
| Required private translation bank contracts | 752 Lessons 2–48 + 60 Lesson 1 items |
| Reconciled required vocabulary | 688 entries across 48 lessons |
| Raw joined vocabulary, including supplemental items | 1,061 lesson rows |
| Apology | 34 sections; 2,000 tokens |
| Unique raster assets visually inspected | 170 |
| Local MP3 files | 67 metadata checks; listening unverified |

These counts overlap: they must not be added to claim a total of independent questions. Early hand-authored material, Unit 0, other instructional Greek in `script.js`, and the published-only teaching differences were read separately. [Source review notes](source-review-log.json) record those routes and source hashes.

Additional findings B01–B13 are recorded in [additional-findings.json](additional-findings.json). They include the Lesson 40 direct-hearing example, ambiguous early exercise wording, contracted καλῶ in composed dialogue, the Classical ἀναγιγνώσκω family in four late readings, an overlapping agreement distractor, a finite reading gloss, the published χαίρει/“writes” mismatch, the overgeneralized Lesson 1 third-person claim, and the obsolete illustration. They are synchronized with their active generated copies and prepared database fields where applicable.

**U01:** Smyth §1869 explicitly allows future infinitives after verbs including ἐθέλω when futurity is stressed. The Lesson 40 Greek remains, with an explanatory gloss. The ordinary present/aorist rule is not a categorical prohibition. [Smyth §1869](https://grammars.alpheios.net/smyth/xhtml/body.1_div1.4_div2.20.html).

**U02/U03/R04 follow-up:** Replaced the importance idiom with πολὺ διαφέρει, all ten reader nouns with correctly inflected articular present participles, and the deliberation idiom (including its Lesson 22 infinitive) with βουλεύομαι. The Lesson 21 second-aorist example now uses literal “took the gifts.” These are evidenced conservative replacements requested by the user; the old forms’ earliest attestations have not been categorically disproved. See the [research record](uncertainties-and-evidence.md) and [revised review release](release/attic-alternatives/review.md).

## Images, documents and audio

Visible Greek in the image contact sheets, relevant full-resolution text images, captions, two SVG assets and the active map PDF was inspected. Classical virtue labels and historical/modern map labels are retained appropriately. Tiny decorative pseudo-writing in some award book/scroll illustrations is not certified as readable Greek and is not used as an assessment model.

All 67 MP3s have readable metadata, totaling 133.7 seconds. Audio input was explicitly unsupported by the tool, so pronunciation and recording-to-label correspondence were **not** verified by listening. The platform `el-GR` speech-synthesis fallback is also unverified as Classical pronunciation. This is an outstanding review item, not a claim that the recordings are wrong.

Historical migrations, archived previews, old specifications, the Module II progress report, administrative PDFs, superseded artwork and GIS archives are separated from active instruction in the [image inventory](image-coverage.csv), [document/archive inventory](document-archive-coverage.json), and [audio inventory](audio-coverage.json). The unrelated private diagnostic PDF was excluded without inspecting its contents. External websites and materials not available in the workspace are not certified.

## Regression and assembly checks

Twenty-nine local checks in [test-suite-results.json](release/test-suite-results.json) pass, including all lesson/module content checks, forms, dictionary citations, vocabulary, gloss styling, translation Unicode/alternatives, grading restoration and required translation/list flows. A legacy `verify-reading-translation` test requires an external database and creates test accounts/records; it was attempted without credentials and stopped before a connection. It was not run against production because writes are reserved for review.

The focused checks cover A01–A30 and additional errors, every one of the 33 perfect-label mappings, alternative Attic answers through the existing scoring path, and unchanged ancient Greek. Stable IDs, revisions, key positions and scoring metadata are compared both in assembled questions and the proposed database content. The scoring function bodies match the pre-change hash. Provider behavior itself has not been live-tested or guaranteed by these simulated-boundary tests.

Fourteen authoring builders were rehearsed in an isolated copy. Generated assessments for Lessons 1 and 5–48 match the reviewed working data; hand-authored Lessons 2–4 have separate content checks. Module III/IV complete lesson objects and Module II question/card outputs were compared. A shared authoring-output guard now prevents ordinary builders from overwriting existing historical migrations. All 49 original SQL files retained their hashes during the rehearsal.

The assembled `dist` site builds successfully. Browser checks used exact assembled file bytes with proposed public API fixtures and a synthetic session; no production request or database write was needed. All 144 lesson pages and 280 available standard activity screens rendered, including card flips and final question counts. All 2,000 Apology inspectors and four reader modes passed, as did eight 390px mobile layouts, image checks and horizontal-overflow checks. Screenshots of all 48 reading-page viewports, mobile samples, Apology and the restored quotation were visually inspected. See [browser results](release/browser/results.json) and contact sheets in that folder. This is local release validation, not verification of a deployed production release.

## Prepared database and release changes

The revised guarded content plan updates **114 content rows**: 28 overrides, 54 published blocks, 16 relational readings, 12 gloss rows and 4 vocabulary rows. It archives the 28 prior override versions. This supersedes the earlier 96-row candidate. The revised SQL subsequently passed a fresh Neon rehearsal and production readback, documented in the production release record. The same-row vocabulary updates preserve stable IDs; existing learner mastery and scores are not recalculated, including the conservative Lesson 34 lexical recast.

Local PostgreSQL-compatible rehearsal verifies every before/after value, transaction conflict refusal, idempotence and preservation of synthetic learner records and old translation checks. SQL uses exact guarded comparisons, so a concurrent publication edit must abort rather than be overwritten. No learner table is mutated by the content SQL. The revised SQL subsequently passed the fresh isolated Neon rehearsal and was applied to production under the user’s explicit release authorization. The earlier 96-row candidate remains historical evidence.

The user approved production release on December 10, 2026. Fresh drift and isolated Neon rehearsal passed; schema 0050 and the exact 114-row content 0051 are applied, commits are pushed and Netlify has published the changes. All 48 live lesson APIs match the rehearsed content. Nine JavaScript/CSS assets match exact bytes, three HTML pages match after documented hosting transformations, and private source paths return 404. The production mobile wrapping follow-up passes bounds checks on all seven affected lessons, with all 48 readings covered locally. Learner tables and historical grades remain unchanged. Full receipts are in the [production release record](release/production/README.md). Audio/media limitations above remain; deployment completion is not whole-course linguistic or pronunciation certification.
