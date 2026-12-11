# Classical Attic linguistic audit — Learn Greek with Xenophon

Review date: **December 10, 2026 (America/New_York)**. Deliverable: findings and proposed corrections only. **Course content was not changed.**

## Overall findings and limits

The course needs corrections beyond the reported φυλάσσει example. This report records **30 confirmed finding groups** and **3 unresolved usage questions**. The groups include period/Attic standard choices, incorrect principal parts, case government, accent teaching, vocabulary alignment, reader annotations and assessment behavior. A group can contain several individual corrections; the count is not a count of erroneous words.

Contextual review covered the main reading passages and grammar teaching material across all 48 lessons, the 689 current reconciled required vocabulary entries, nine shared paradigm resources and eleven principal-part entries. Required translation model Greek was reviewed across the 752 Lesson 2–48 items and the 60 separate Lesson 1 translation items. Repeated model sentences were reviewed through their reading/grammar context; 173 otherwise-new models were read separately. All 34 Apology sections were collated against the Marchant 1921 Greek source at word-token level. Current production lesson content was accessed read-only and all 48 public lesson-content endpoints were checked.

**This is not a certification that every course string is correct.** The much larger exercise/quiz/flashcard/distractor/feedback corpus received extraction, occurrence tracing and selected contextual review, not a complete independent judgment of every item. Reading glosses and the Apology’s word annotations received targeted review; all annotations, English reader translations and linked word indices were not independently verified. Historical documents, archives, embedded image text and audio remain incompletely reviewed. Those limits appear explicitly in the coverage matrix. No student records or private learner submissions were retrieved. No production writes, build, deployment or live AI grading calls were made.

The audit therefore delivers a course-wide inventory, substantive linguistic review, concrete corrections and a precise remaining-review list. It does **not** fulfill a stronger claim that every instructional example in every assessment and historical artifact has received complete contextual review.

## Language standard

Use fifth- and fourth-century BCE Attic prose, with Xenophon as the principal model, for newly composed practice. Judge each form in its meaning and construction. Preserve genuine ancient wording, proper names, quoted poetry and documented variants; explain them when they differ from the production target. A form’s later use does not disqualify earlier Attic use. A broad dictionary lemma is not necessarily the right displayed course form.

Classifications below separate dialect/period choices, morphology, syntax, lexical sense, orthography and assessment pedagogy. “Confirmed” includes conservative course-standard editorial choices explicitly identified as such; it does not mean every rejected alternative is impossible Greek. High confidence applies to the stated, scoped claim. Unresolved items are excluded from the correction batches until their evidence is settled. No blanket σσ→ττ, ρσ→ρρ, vowel, accent or lemma substitutions are proposed.

## Repository instructions, authority and serving path

No applicable AGENTS.md was found in the inspected workspace, parents or relevant nested source directories. This checkout is a copied workspace without .git; no commit SHA is asserted. The content and assembly files were inspected before the linguistic pass. Existing documentation convention is a report folder under docs/reports; this folder follows that convention.

1. netlify.toml invokes scripts/build-site.mjs. The build runs vocabulary reconciliation, then creates dist. It was deliberately not run because it rewrites course artifacts.
2. lesson-data.js is the browser fallback. lesson.js loads it and merges the lesson API response; authoritative flags can replace sections, otherwise grammar/activities can retain fallback examples or questions. The browser vocabulary application also replaces vocabulary with vocabulary-data.js.
3. netlify/functions/lesson-content.mts assembles canonical metadata, legacy lesson_content_overrides, source=lesson_publish content blocks and relational content. Reading precedence is legacy override reading, then published block, then relational reading. Other published sections can supersede the override; activities merge. The API always supplies imported content/vocabulary/reconciled.mjs vocabulary. Correcting relational vocabulary alone will not fix that display.
4. content/lessons, scripts/build-lesson-*.mjs, Module II builders and scripts/module3|module4 supply structured/generator sources. Release builders produce root browser content and database SQL. The reconciler produces reconciled.json, reconciled.mjs and vocabulary-data.js; its input and manual overrides need correction before regeneration. No single file owns every lesson category.
5. content/grammar-translations.json and content/lesson-1-translations.json contain private reference answers, injected through the lesson AI assembly. Public activities strip private model fields. Correcting only visible lesson text leaves these references wrong.
6. db migrations/backfills record history. Existing applied migrations must not be edited as if they changed production; use a new narrowly scoped content update after approval. Preserve lesson, question and vocabulary IDs and all student records.

### Production versus local snapshot

Read-only inspection used Neon project steep-art-72994556, production branch br-hidden-bird-amzomz4b. It found 48 published numbered lessons and 48 overrides, no draft rows, 301 content blocks, 48 relational readings, 1,927 gloss rows, 1,025 vocabulary_items rows and 1,061 joined lesson-vocabulary rows. The relational exercises and quiz_questions tables were empty: active banks reside in JSON. The 13 older lesson_content_override blocks are distinguished from the 288 lesson_publish blocks. Archived QA branches were not audited as production drafts.

All public /api/lesson-content?slug=lesson-N responses reported canonical_database and override versions matching the database snapshot. The observed ready deployment was 6b1b00ab2e60eb44c0911ec4 on [the live course](https://learn-greek-xenophon.netlify.app). Downloaded live lesson.js, vocabulary-data.js, forms-data.js, principal-parts-data.js and Apology data/reader scripts matched the local copies. Live lesson-data.js differed: late-reading/gloss additions in lessons 28, 29, 31, 32, 34–40 and 41–43, 45 match the current database material. These differences were included in the reading review. This is a dated observation, not a guarantee against later edits.

Four lesson_publish block values differed from their corresponding override fields: Lesson 2 enrichment, Lesson 4 reading, Lesson 12 culture and Lesson 12 activities. The Lesson 4 reading block is shadowed by the override reading; the others enter the served assembly. Their difference is an assembly fact, not automatically a linguistic error.

## Inventory and traceable coverage

Companion files:

- [coverage.csv](coverage.csv): every lesson plus shared-resource rows; complete, partial and not-applicable categories are explicit.
- [reading-provenance.csv](reading-provenance.csv): each reading’s classification and source note from the current public response.
- [findings.csv](findings.csv) and [findings.json](findings.json): proposed wording, rationale, source and synchronization fields.
- [occurrences.csv](occurrences.csv): related lexical/text matches in local sources, structured browser data, overrides, relational records and public responses, with line/JSON-pointer/record locators.
- [source-inventory.json](source-inventory.json): 369 text-source hashes, including 186 Greek-bearing files, with authority/review roles.
- [media-inventory.csv](media-inventory.csv): image/document/archive/audio inventory and inspection limits, including derived copies.
- [supplementary-text-inventory.json](supplementary-text-inventory.json) and [artifact-inventory.csv](artifact-inventory.csv): other text containers (including build configuration and map GeoJSON) and all workspace source/support/derived files except dependencies and internal control directories. Map/GIS attributes and archive contents are not thereby linguistically certified.
- [assessment-inventory.csv](assessment-inventory.csv): per-lesson activity/question/card counts from local fallback and public API, before browser merging. The local fallback contains 6,838 question records (6,796 distinct IDs), including reused examples; this count excludes cards and the separate private translation banks.
- [grading-probe.json](grading-probe.json): reproducible local exact-reference acceptance result; no AI request or learner submission.
- [apology-collation.json](apology-collation.json) and [verification.json](verification.json): section token comparisons, snapshot/version metadata and unchanged-source verification.

The occurrence ledger deliberately includes correct parallels, dictionary aliases, intentional distractors and historical matches. **A hit is not automatically an error.** Broad roots such as ἀκού- identify constructions requiring contextual triage. The ledger is a dependency/search map, not a bulk-edit list or proof that every related occurrence has the same fault. Structured keys disambiguate large/minified files; database rows use stable IDs where available. Report findings identify the actual confirmed instances.

The main readings are early reconstructions or explicitly adapted/composed source-based Greek. They must not be evaluated as though every sentence were Xenophon’s verbatim wording. The full Apology reader is different: its ancient Greek was compared with a Greek edition. All 34 sections match its word-token sequence apart from initial capitalization οὕτως/Οὕτως in §10; punctuation/spacing differences are outside that token comparison. Editorial bracketed words in §§10, 19 and 26 were preserved. Embedded exact quotations in lesson/culture material still require individual collation; source labels alone do not establish textual accuracy. The home-page quotation was separately checked and is A22.

### Lesson matrix (compact)

R = main reading contextual review complete; G = teaching explanations/paradigms/worked examples complete; V = current reconciled required vocabulary complete; T = required translation model Greek reviewed; P = partial contextual review of glosses/assessment/feedback/media. “Complete” applies to that defined category, not the whole lesson. Every row is published and was checked against a current override and public API response. The CSV gives the detailed limitations and source references.

| Lesson | Module | Reading | Grammar | Vocabulary | Required models | Glosses / assessments / media |
|---|---|---|---|---|---|---|
| 1 | 1 | R | G | V | T | P |
| 2 | 1 | R | G | V | T | P |
| 3 | 1 | R | G | V | T | P |
| 4 | 1 | R | G | V | T | P |
| 5 | 1 | R | G | V | T | P |
| 6 | 1 | R | G | V | T | P |
| 7 | 1 | R | G | V | T | P |
| 8 | 1 | R | G | V | T | P |
| 9 | 1 | R | G | V | T | P |
| 10 | 1 | R | G | V | T | P |
| 11 | 1 | R | G | V | T | P |
| 12 | 1 | R | G | V | T | P |
| 13 | 2 | R | G | V | T | P |
| 14 | 2 | R | G | V | T | P |
| 15 | 2 | R | G | V | T | P |
| 16 | 2 | R | G | V | T | P |
| 17 | 2 | R | G | V | T | P |
| 18 | 2 | R | G | V | T | P |
| 19 | 2 | R | G | V | T | P |
| 20 | 2 | R | G | V | T | P |
| 21 | 2 | R | G | V | T | P |
| 22 | 2 | R | G | V | T | P |
| 23 | 2 | R | G | V | T | P |
| 24 | 2 | R | G | V | T | P |
| 25 | 3 | R | G | V | T | P |
| 26 | 3 | R | G | V | T | P |
| 27 | 3 | R | G | V | T | P |
| 28 | 3 | R | G | V | T | P |
| 29 | 3 | R | G | V | T | P |
| 30 | 3 | R | G | V | T | P |
| 31 | 3 | R | G | V | T | P |
| 32 | 3 | R | G | V | T | P |
| 33 | 3 | R | G | V | T | P |
| 34 | 3 | R | G | V | T | P |
| 35 | 3 | R | G | V | T | P |
| 36 | 3 | R | G | V | T | P |
| 37 | 4 | R | G | V | T | P |
| 38 | 4 | R | G | V | T | P |
| 39 | 4 | R | G | V | T | P |
| 40 | 4 | R | G | V | T | P |
| 41 | 4 | R | G | V | T | P |
| 42 | 4 | R | G | V | T | P |
| 43 | 4 | R | G | V | T | P |
| 44 | 4 | R | G | V | T | P |
| 45 | 4 | R | G | V | T | P |
| 46 | 4 | R | G | V | T | P |
| 47 | 4 | R | G | V | T | P |
| 48 | 4 | R | G | V | T | P |

Shared references: forms and principal-part text data received complete contextual review. Introduction, cumulative review questions, AI-generated outputs, annotation banks, historical sources and media retain the partial coverage stated in coverage.csv. Only a Module I cumulative exam bank was located; later end-lesson quizzes are included in the assessment inventory, not represented as separately verified module examinations.

## Findings table

Exact source keys and database matches supplement the primary locators below. Paragraph indices are zero-based when shown with brackets; Apology word numbers are one-based within each section. Text locators take precedence if a source has since shifted.

| ID | Scope | Classification | Priority / confidence | Issue |
|---|---|---|---|---|
| A01 | Lessons 2, 3, 7 | Dialect / instructional standard | P1 / High | Use the course Attic φυλάττω family |
| A02 | Lesson 7 | Period / lexical form | P2 / High | Prefer Classical Δημήτηρ in the composed procession |
| A03 | Principal-parts reference | Dialect / register | P2 / High | Do not teach ἐγενήθην as an ordinary core principal part |
| A04 | Principal-parts reference | Period / register | P2 / High | Remove later βλέπω principal parts from the unmarked core |
| A05 | Required translation, Lesson 33 | Period / preferred Attic usage | P2 / High | Use the ordinary answering aorist in the model |
| A06 | Lesson 34 | Period / lexical register | P2 / High for conservative course choice | Express attention with a Classical prose construction |
| A07 | Principal-parts reference | Morphology | P1 / High | Correct τίθημι perfect middle/passive |
| A08 | Lesson 11 vocabulary | Morphology / dictionary citation | P2 / High | Correct the gender citation for Delphi |
| A09 | Lesson 44 vocabulary / reconciliation | Morphology / Unicode / lexical alignment | P1 / High | Do not turn κοινή into the adverb κοινῇ |
| A10 | Lessons 1, 12, 13, 15, 27, 32, 41, 42 | Vocabulary / contextual morphology | P2 / High | Restore person, case and comparison in contextual vocabulary glosses |
| A11 | Lesson 3 vocabulary | Part of speech | P2 / High | Classify ἐκεῖ as an adverb |
| A12 | Lesson 2 reading | Syntax / case government | P2 / High | Use the ordinary personal complement of κελεύω |
| A13 | Lessons 3, 6, 7, 10, 14 and related models | Syntax / case government | P2 / High | Teach personal listening with the appropriate genitive |
| A14 | Lesson 43 reading | Syntax | P2 / High | Give δεῖ its accusative infinitive subject |
| A15 | Lesson 46 reading | Syntax / government | P2 / High | Use an ordinary genitive complement of δεῖται |
| A16 | Lesson 41 reading | Syntax / intended meaning | P2 / High | Ask who benefits from the proposals |
| A17 | Lesson 10 | Orthography / proper name | P2 / High | Correct the nominative accent of Proxenus |
| A18 | Lesson 9 grammar | Pedagogy / accentuation | P2 / High | Correct the explanation of λύουσι accent |
| A19 | Lesson 45 grammar | Orthography | P2 / High | Correct the perfect accent in Lesson 45 |
| A20 | Required translation, Lesson 22 | Orthography | P2 / High | Correct the singular second-aorist imperative accent |
| A21 | Shared forms reference | Orthography | P3 / High | Use grave on the article in connected reference labels |
| A22 | Home-page quotation | Quotation / syntax / attribution | P2 / High | Restore the quotation’s governing clause or label an adaptation |
| A23 | Introduction | Assessment / answer key | P2 / High | Remove ambiguity in the παιδεία diphthong question |
| A24 | Module IV word study | Lexical pedagogy / etymology | P2 / High | Do not imply unrelated word-study items share a root |
| A25 | Apology reader §§2–34 | Parsing / pedagogical mapping | P2 / High | Present imported perfect morphology in Classical terminology |
| A26 | Apology §20 | Lemma / contextual meaning | P2 / High | Parse γειναμένοις under γείνομαι |
| A27 | Apology §29 | Gloss / morphology | P2 / High | Correct the person/number of ἡμῶν |
| A28 | Apology §§18, 20, 32, 33 | Lexical / voice / comparison | P2 / High | Replace generic reader glosses with the contextual sense |
| A29 | Translation grading | Assessment / acceptance policy | P1 / High | Prevent an erroneous model from automatically passing grading |
| A30 | Module I review / Lesson 11 | Assessment / distractor | P2 / High | Make the vocabulary-practice distractor unambiguously wrong |
| U01 | Lesson 40 | Uncertain idiom | Review / Medium | Review the future infinitive after ἐθέλει |
| U02 | Lesson 40 | Uncertain lexical meaning | Review / Medium | Check the semantic period of “has significance” |
| U03 | Late lessons, metatext | Uncertain lexical register | Review / Open | Check reader terminology against the period standard |

### A01 — Use the course Attic φυλάττω family

**Confirmed; High.** Lessons 2, 3, 7. Dialect / instructional standard.

**Locator:** `lesson-data.js → lesson-2/3.reading and grammar; content/grammar-translations.json → lesson-7-grammar-english-greek-8`.

**Current:** ἡ μήτηρ τὸν οἶκον φυλάσσει. / φυλάσσειν / φυλάσσουσιν / lemma φυλάσσω

**Proposed:** ἡ μήτηρ τὸν οἶκον φυλάττει. / φυλάττειν / φυλάττουσιν / lemma φυλάττω

Normalize this specific lexical family in composed instructional prose, vocabulary and models. This does not authorize replacing every σσ in the course. Historical headwords may remain as searchable aliases.

**Evidence:** [Smyth §§78–79](https://www.ccel.org/s/smyth/grammar/html/smyth_1d_uni.htm).

**Dependencies:** L2/L3 source readings and teaching tables → lesson-data.js, reconciled vocabulary/flashcards, required translations, overrides, relational reading/gloss/vocabulary rows. Search every form and feedback occurrence; retain intentional wrong choices with explicit explanations.

### A02 — Prefer Classical Δημήτηρ in the composed procession

**Confirmed; High.** Lesson 7. Period / lexical form.

**Locator:** `lesson-7.reading.paragraphs[5].greek (locate by text)`.

**Current:** ἡ Δήμητρα τὴν Κόρην ζητεῖ.

**Proposed:** ἡ Δημήτηρ τὴν Κόρην ζητεῖ.

The standard Classical nominative is Δημήτηρ. LSJ also records Δημήτρα in later material; this is a course-period normalization, not a claim that the latter is unattested Greek. Preserve the name Κόρη.

**Evidence:** [LSJ, Δημήτηρ](https://atlas.perseus.tufts.edu/dictionaries/entry/urn%3Acite2%3Ascaife-viewer%3Adictionaries.v1%3Alsj-n24373/).

**Dependencies:** build-lesson-7.mjs, content/lessons/lesson-7.json, lesson-data.js, current override/readings, relevant gloss and model copies.

### A03 — Do not teach ἐγενήθην as an ordinary core principal part

**Confirmed; High.** Principal-parts reference. Dialect / register.

**Locator:** `principal-parts-data.js → γίγνομαι.principalParts.aoristPassive`.

**Current:** γίγνομαι … ἐγενήθην

**Proposed:** γίγνομαι … [no ordinary core sixth part]; note: ἐγενήθην is dialectal / late comic Attic

Smyth labels this aorist passive Doric, Ionic, and late Attic comedy. A form occurring in Attic comedy is not automatically suitable for elementary Xenophontic prose. Keep ἐγενόμην and legitimate γεγένημαι.

**Evidence:** [Smyth, verb appendix, γίγνομαι / γείνομαι](https://grammars.alpheios.net/smyth/xhtml/ppg.html).

**Dependencies:** Reference data, practice pools and any six-part completeness assumptions; display an em dash with a period note, not an invented replacement.

### A04 — Remove later βλέπω principal parts from the unmarked core

**Confirmed; High.** Principal-parts reference. Period / register.

**Locator:** `principal-parts-data.js → βλέπω.principalParts`.

**Current:** βέβλεφα / βέβλεμμαι / ἐβλέφθην

**Proposed:** Omit these from the ordinary Classical prose drill, or label their later attestations explicitly.

LSJ dates the perfect and passive evidence predominantly to later writers; the aorist passive evidence is compound / later. Keep the Classical present, future βλέψομαι and aorist ἔβλεψα. Do not force every verb into six routinely used principal parts.

**Evidence:** [LSJ, βλέπω, introductory forms](https://atlas.perseus.tufts.edu/dictionaries/entry/urn:cite2:scaife-viewer:dictionaries.v1:lsj-n20097/).

**Dependencies:** principal-parts-data.js and dynamically generated reference/practice displays; no global ban on the root βλέπ-.

### A05 — Use the ordinary answering aorist in the model

**Confirmed; High.** Required translation, Lesson 33. Period / preferred Attic usage.

**Locator:** `content/grammar-translations.json → lesson-33-grammar-english-greek-6`.

**Current:** οἱ φίλοι ἀπεκρίθησαν.

**Proposed:** οἱ φίλοι ἀπεκρίναντο.

For “the friends answered,” the middle aorist agrees with the lesson’s own teaching. LSJ records limited / disputed early exceptions and a Xenophon manuscript variant. Preserve such a variant in an exact quotation, and preserve true passive “were separated” elsewhere.

**Evidence:** [LSJ, ἀποκρίνω, middle and aorist variants](https://cld.bbaw.de/lemma/grc/ἀποκρίνω).

**Dependencies:** Private model bank, source-generator example if present, grading revision and accepted-model cache.

### A06 — Express attention with a Classical prose construction

**Confirmed; High for conservative course choice.** Lesson 34. Period / lexical register.

**Locator:** `scripts/module3/readings.mjs → Lesson 34 final paragraph and vocabulary`.

**Current:** οὐ ποτὸν μόνον, ἀλλὰ καὶ λόγον καὶ προσοχήν.

**Proposed:** οὐ ποτὸν μόνον, ἀλλὰ καὶ λόγον. καὶ ἀλλήλοις τὸν νοῦν προσέχομεν.

LSJ’s attention noun προσοχή is supported by Hellenistic and later evidence. Prefer the established Classical verbal idiom for this course composition. The source evidence supports a conservative editorial choice, not proof from silence that the noun could never have existed earlier.

**Evidence:** [LSJ, προσοχή](https://cld.bbaw.de/lemma/grc/προσοχή).

**Dependencies:** Module 3 reading/vocabulary generator, lesson 34 JSON/root fallback, override/reading, glosses and flashcards; replace the noun vocabulary item with the phrase as supported reading, retaining stable identifiers where feasible.

### A07 — Correct τίθημι perfect middle/passive

**Confirmed; High.** Principal-parts reference. Morphology.

**Locator:** `principal-parts-data.js:118,124 → τίθημι.notes / perfectMiddlePassive.form`.

**Current:** κέκειμαι

**Proposed:** τέθειμαι; note that κεῖμαι commonly serves as the perfect passive in meaning.

κέκειμαι is not the principal part given by Smyth for τίθημι. Distinguish the morphology of κεῖμαι (present) from its function as a state resulting from putting.

**Evidence:** [Smyth, verb appendix, τίθημι](https://grammars.alpheios.net/smyth/xhtml/ppt.html).

**Dependencies:** Both the principal-part cell and prose note, plus generated practice using that cell; check that κεῖμαι is not relabeled morphologically perfect.

### A08 — Correct the gender citation for Delphi

**Confirmed; High.** Lesson 11 vocabulary. Morphology / dictionary citation.

**Locator:** `scripts/build-lesson-11.mjs → vocabulary; reconciled vocabulary lesson 11`.

**Current:** Δελφοί, Δελφῶν, αἱ

**Proposed:** Δελφοί, Δελφῶν, οἱ

The place name is masculine plural. Xenophon’s εἰς Δελφούς (Anabasis 3.1.5–6) supplies the masculine accusative. Preserve the correct dative Δελφοῖς and the name’s spelling.

**Evidence:** [Xenophon, Anabasis, Marchant Greek text, Perseus XML](https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/master/data/tlg0032/tlg006/tlg0032.tlg006.perseus-grc2.xml).

**Dependencies:** Source vocabulary, root/generated lists, flashcards and relational dictionary_form; preserve record IDs.

### A09 — Do not turn κοινή into the adverb κοινῇ

**Confirmed; High.** Lesson 44 vocabulary / reconciliation. Morphology / Unicode / lexical alignment.

**Locator:** `content/vocabulary/reconciled.json → 44.Adverbs; scripts/reconcile-vocabulary.mjs → normalize / reading-form selection`.

**Current:** greek: κοινὴ; lemma/dictionaryForm: κοινῇ; English: in common

**Proposed:** Remove/defer the unattested adverb entry from this lesson’s required list; if teaching the reading form, label κοινὴ as the feminine adjective κοινός, “common.”

The reading has ἡ κοινὴ πολιτεία, not an adverb. Removing all combining marks also removes iota subscript and collapses κοινή / κοινῇ. The passage form is correct and must stay. Decide whether the already-known adjective needs any new required entry.

**Evidence:** [Smyth §§149–178](https://ccel.org/s/smyth/grammar/html/smyth_1f_uni.htm).

**Dependencies:** reading-form-overrides.json plus reconciler identity rules → reconciled.json/.mjs, vocabulary-data.js; update any flashcard/DB copies without altering the correct reading. Add a focused iota-subscript identity check.

### A10 — Restore person, case and comparison in contextual vocabulary glosses

**Confirmed; High.** Lessons 1, 12, 13, 15, 27, 32, 41, 42. Vocabulary / contextual morphology.

**Locator:** `content/vocabulary/reconciled.json → lesson and Greek entry; exact keys in occurrence ledger`.

**Current:** ποιεῖς: does, makes; κρίνας: decide, judge; ἐμαυτὸν: of myself; παρασκευαζόμενοι: prepare for oneself; ἡσυχώτερον: quiet; εὐδαιμονέστατός: happy, flourishing; σκεύη: piece of equipment; κοσμήσουσιν: they adorn; σαφέστερον: clear

**Proposed:** ποιεῖς: you do/make; κρίνας: having decided/judged; ἐμαυτὸν: myself; παρασκευαζόμενοι: preparing themselves/their equipment; ἡσυχώτερον: more quietly; εὐδαιμονέστατός: happiest/most fortunate; σκεύη: equipment/pieces of equipment; κοσμήσουσιν: they will adorn; σαφέστερον: clearer (with λόγον).

Dictionary meanings may remain broad under the lemma, but the displayed reading form needs a gloss matching person, case, participial form, comparison and future time. These are not dialect faults. Verify the exact reading context again when applying the proposed gloss.

**Evidence:** [Atticism project, ἥσυχος and ἡσύχιος](https://atticism.eu/corpus/item/view?id=f0c6de6d-bb98-4204-8fba-6aed2073d9c7).

**Dependencies:** Edit the owning lexical/context overrides rather than only the generated output; regenerate all three vocabulary outputs, then align flashcards, reading glosses and database glossary fields. Retain correct dictionary citation forms.

### A11 — Classify ἐκεῖ as an adverb

**Confirmed; High.** Lesson 3 vocabulary. Part of speech.

**Locator:** `content/vocabulary/reconciled.json → 3.Verbs.items[greek=ἐκεῖ]`.

**Current:** Category: Verbs; ἐκεῖ = there

**Proposed:** Category: Adverbs; ἐκεῖ = there

A suffix heuristic has grouped the adverb as a verb. Do not infer part of speech from a final -ει sequence without a lexical override.

**Evidence:** directly inspected course source / answer-key behavior; this finding does not depend on a disputed dialect attribution.

**Dependencies:** Add the lexical part-of-speech override in the reconciler; regenerate vocabulary outputs. Check other indeclinables by lemma, not a blanket ending rule.

### A12 — Use the ordinary personal complement of κελεύω

**Confirmed; High.** Lesson 2 reading. Syntax / case government.

**Locator:** `lesson-2.reading.paragraphs[2].greek`.

**Current:** ἡ μήτηρ τοῖς δούλοις κελεύει.

**Proposed:** ἡ μήτηρ τοὺς δούλους κελεύει.

For this elementary “the mother gives orders to the slaves,” use the normal Attic accusative of the person commanded. The bare command can remain elliptical at this lesson level. Datives found in Homer or special later constructions do not justify teaching this as the default Attic pattern.

**Evidence:** [Liddell & Scott, κελεύω](https://atlas.perseus.tufts.edu/dictionaries/entry/urn%3Acite2%3Ascaife-viewer%3Adictionary-entries.atlas_v1%3Amiddle-liddell.perseus-eng2-n17701/).

**Dependencies:** Lesson 2 reading source, all model/gloss copies, override and relational reading. Do not change datives after different verbs such as λέγω or παρακελεύομαι.

### A13 — Teach personal listening with the appropriate genitive

**Confirmed; High.** Lessons 3, 6, 7, 10, 14 and related models. Syntax / case government.

**Locator:** `lesson-data.js → reading / grammar examples; content/grammar-translations.json`.

**Current:** τὸν πατέρα ἀκούει; τὸν Σωκράτη ἀκούουσιν; τὴν Μυρρίνην ἀκούουσιν; τὸν ῥήτορα ἀκούουσιν; σὺ με ἀκούεις; ὑμεῖς ἡμᾶς ἀκούετε

**Proposed:** τοῦ πατρὸς ἀκούει; τοῦ Σωκράτους ἀκούουσιν; τῆς Μυρρίνης ἀκούουσιν; τοῦ ῥήτορος ἀκούουσιν; σὺ ἐμοῦ ἀκούεις; ὑμεῖς ἡμῶν ἀκούετε

Smyth §1361 distinguishes the person/sound-source (genitive) from words or information heard (normally accusative). These examples intend listening directly to the speaker. Audit by meaning: accusative-plus-participle reports and “hear about someone” can be legitimate. The ledger therefore marks all ἀκού- matches for contextual triage, not automatic replacement.

**Evidence:** [Smyth §§1361–1364, 1398–1400](https://services.perseids.org/sg/body.1_div1.4_div2.18.html).

**Dependencies:** Early-lesson generators, readings, grammar tables/examples/checks, model banks, feedback and DB copies. Use genitive forms with correct accents; changing με to enclitic μου requires attention to the preceding word’s accent, so the proposed emphatic ἐμοῦ avoids silently creating a new accent error.

### A14 — Give δεῖ its accusative infinitive subject

**Confirmed; High.** Lesson 43 reading. Syntax.

**Locator:** `lesson-43.reading final teaching paragraph`.

**Current:** ἡ γὰρ ὀρθὴ γραμματικὴ δεῖ καὶ τοὺς ποιοῦντας σαφεῖς ποιεῖν.

**Proposed:** τὴν γὰρ ὀρθὴν γραμματικὴν δεῖ καὶ τοὺς ποιοῦντας σαφεῖς ποιεῖν.

The composed sentence uses impersonal δεῖ; its expressed infinitive subject needs the accusative, not nominative. No extra syntactic construction is introduced by this repair.

**Evidence:** [Smyth §§1972, 1985b, 1998](https://services.perseids.org/sg/body.1_div1.4_div2.21.html).

**Dependencies:** scripts/module4/readings.mjs, lesson 43 structured/root content and production override/reading; synchronize any full-reading translation exemplar.

### A15 — Use an ordinary genitive complement of δεῖται

**Confirmed; High.** Lesson 46 reading. Syntax / government.

**Locator:** `lesson-46.reading final paragraph`.

**Current:** τὸ δεύτερον πλείω ἀπόδειξιν δεῖται.

**Proposed:** τὸ δεύτερον πλείονος ἀποδείξεως δεῖται.

Smyth §1398 permits the accusative especially with neuter pronouns/adjectives; the full noun phrase here should use the straightforward genitive complement. πλείω itself is a legitimate contracted comparative form; the problem is this complement construction.

**Evidence:** [Smyth §§1361–1364, 1398–1400](https://services.perseids.org/sg/body.1_div1.4_div2.18.html).

**Dependencies:** scripts/module4/readings.mjs, lesson 46 JSON/root, override and relational reading; update full-reading model and gloss for the changed phrase.

### A16 — Ask who benefits from the proposals

**Confirmed; High.** Lesson 41 reading. Syntax / intended meaning.

**Locator:** `lesson-41.reading.paragraphs[4].greek`.

**Current:** ὁ δὲ ἀναγνώστης ζητεῖ τίς τῶν προτάσεων ὠφελεῖται.

**Proposed:** ὁ δὲ ἀναγνώστης ζητεῖ τίνα αἱ προτάσεις ὠφελοῦσιν.

The current partitive phrase asks which of the proposals benefits (and its masculine τίς conflicts with feminine προτάσεων). The next sentence lists the farmer, city and ruler as beneficiaries. The active question “whom do the proposals benefit?” expresses that intention with familiar grammar.

**Evidence:** [Smyth §§1361–1364, 1398–1400](https://services.perseids.org/sg/body.1_div1.4_div2.18.html).

**Dependencies:** Module 4 reading source → all active reading copies, full-reading reference and gloss for προτάσεις / ὠφελοῦσιν.

### A17 — Correct the nominative accent of Proxenus

**Confirmed; High.** Lesson 10. Orthography / proper name.

**Locator:** `scripts/build-lesson-10.mjs; lesson-10 reading / vocabulary`.

**Current:** Προξένος

**Proposed:** Πρόξενος

The nominative is Πρόξενος; keep genitive Προξένου. This is an accent correction to a proper name, not dialect normalization.

**Evidence:** [Xenophon, Anabasis, Marchant Greek text, Perseus XML](https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/master/data/tlg0032/tlg006/tlg0032.tlg006.perseus-grc2.xml).

**Dependencies:** Reading source, inflected display / lemma / dictionary citation, flashcards, model answers and DB copies; do not replace valid Προξένου.

### A18 — Correct the explanation of λύουσι accent

**Confirmed; High.** Lesson 9 grammar. Pedagogy / accentuation.

**Locator:** `lesson-9.grammar.sections[2].body[0] (text locator)`.

**Current:** λύουσι: accent on the next-to-last syllable

**Proposed:** λύομεν and λύουσι both have an acute on the antepenult. The final ι in -ουσι(ν) is short; the long ου in the penult does not prevent recessive accent on the antepenult.

The form λύουσι is already correct. The explanation confuses the penult’s vowel quantity with the ultima rule and teaches a false accent procedure.

**Evidence:** [Smyth §§149–178](https://ccel.org/s/smyth/grammar/html/smyth_1f_uni.htm).

**Dependencies:** Lesson 9 grammar generator, summary/check/feedback copies and current grammar content block as well as override.

### A19 — Correct the perfect accent in Lesson 45

**Confirmed; High.** Lesson 45 grammar. Orthography.

**Locator:** `scripts/module4/grammar.mjs:295; lesson-45.grammar.sections[1].body[1]`.

**Current:** πεπείσμαι

**Proposed:** πέπεισμαι

The finite perfect middle/passive has recessive accent. Other tables in the course already give the correct form.

**Evidence:** [Smyth §§149–178](https://ccel.org/s/smyth/grammar/html/smyth_1f_uni.htm).

**Dependencies:** Owning grammar source, generated explanations/summary/feedback and published grammar block. Preserve already-correct πέπεισμαι.

### A20 — Correct the singular second-aorist imperative accent

**Confirmed; High.** Required translation, Lesson 22. Orthography.

**Locator:** `content/grammar-translations.json → lesson-22-grammar-english-greek-6`.

**Current:** ἴδε τὸν στρατηγόν.

**Proposed:** ἰδὲ τὸν στρατηγόν.

The exceptional second-aorist singular imperative is ἰδέ; its final acute becomes grave before the next accented word. Plural ἴδετε is correctly recessive and must not be changed.

**Evidence:** [Smyth §424b, exceptional second-aorist imperatives](https://ccel.org/s/smyth/grammar/html/smyth_2Vo_uni.htm), [Smyth §§149–178](https://ccel.org/s/smyth/grammar/html/smyth_1f_uni.htm).

**Dependencies:** Private translation model and source example if any, rubric/cache revision. Add separate singular/plural exception checks.

### A21 — Use grave on the article in connected reference labels

**Confirmed; High.** Shared forms reference. Orthography.

**Locator:** `forms-data.js → gift/body page titles / headwords`.

**Current:** τό δῶρον; τό σῶμα

**Proposed:** τὸ δῶρον; τὸ σῶμα

An isolated paradigm article τό is correct; the article immediately preceding a noun in a connected phrase takes the grave. Do not change every standalone τό cell.

**Evidence:** [Smyth §§149–178](https://ccel.org/s/smyth/grammar/html/smyth_1f_uni.htm).

**Dependencies:** Reference labels / headings only, plus any generated matching titles; retain isolated article paradigm forms.

### A22 — Restore the quotation’s governing clause or label an adaptation

**Confirmed; High.** Home-page quotation. Quotation / syntax / attribution.

**Locator:** `index.html:333 alt text; assets/quote-banner.png bitmap`.

**Current:** ὁ μὴ εἰδὼς τὴν αὑτοῦ δύναμιν ἀγνοεῖν ἑαυτόν.

**Proposed:** Adapted from Memorabilia 4.2.25: ὁ μὴ εἰδὼς τὴν αὑτοῦ δύναμιν ἀγνοεῖ ἑαυτόν. Alternatively quote the full source sentence retaining δοκεῖ and ἀγνοεῖν.

The ancient infinitive depends on the omitted δοκεῖ in οὕτως ἔμοιγε δοκεῖ, ἔφη, … . The cropped phrase is printed and translated as a complete assertion. Preserve the authentic source; make the finite version explicitly an adaptation. αὑτοῦ is authentic and needs no replacement.

**Evidence:** [Xenophon, Memorabilia 4.2.25, Marchant Greek text, Perseus XML](https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/master/data/tlg0032/tlg002/tlg0032.tlg002.perseus-grc2.xml).

**Dependencies:** Visible bitmap and accessible alt text must agree. A later image edit is necessary; this review does not change either. Recheck attribution and English wording together.

### A23 — Remove ambiguity in the παιδεία diphthong question

**Confirmed; High.** Introduction. Assessment / answer key.

**Locator:** `script.js → id diph-paideia`.

**Current:** Which diphthong appears in παιδεία? Choices αι / ει / οι / ου; only αι accepted.

**Proposed:** Which diphthong begins παιδεία? Keep αι as the correct answer.

Both αι and ει occur in the written word and the course includes ει among its diphthongs. The narrower prompt makes the keyed answer unique without changing the lesson’s pronunciation convention.

**Evidence:** directly inspected course source / answer-key behavior; this finding does not depend on a disputed dialect attribution.

**Dependencies:** Prompt and explanation together, in root script and build copy. Verify every distractor against the revised wording.

### A24 — Do not imply unrelated word-study items share a root

**Confirmed; High.** Module IV word study. Lexical pedagogy / etymology.

**Locator:** `scripts/build-module-4-content.mjs:30 → shared wordStudy body`.

**Current:** A shared root connects meanings but does not make the words interchangeable in a sentence.

**Proposed:** Compare these related ideas. Explain how each word functions in the argument; do not assume that the words share a root.

The template is applied to semantic sets such as κατηγορία / ἀπολογία / μαρτυρία (39), κοινός / ἴδιος / συμφέρον (41), γράφω / κατάλογος / ἐξαλείφω (43), and others, whose roots are not shared. Retain specific root-family explanations where they are actually warranted, e.g. a genuine γράφω family.

**Evidence:** directly inspected course source / answer-key behavior; this finding does not depend on a disputed dialect attribution.

**Dependencies:** Correct the template and resulting word-study blocks / feedback in lessons 37–48. Affected mixed sets include 39–41, 43–46 and 48; do not declare every set etymologically related.

### A25 — Present imported perfect morphology in Classical terminology

**Confirmed; High.** Apology reader §§2–34. Parsing / pedagogical mapping.

**Locator:** `apology-reader-data.js → words[*][3], 33 perfective-present labels`.

**Current:** verb · present, perfective … e.g. εἴρηκα, τετυχηκέναι, τεθνάναι, μεμνῆσθαι

**Proposed:** perfect active indicative 1 singular (εἴρηκα); perfect active infinitive (τετυχηκέναι, τεθνάναι); perfect middle infinitive (μεμνῆσθαι). Explain present-state meaning separately.

The imported “present, perfective” is a treebank feature mapping, not a useful classroom tense label. Do not confuse perfect forms with a present indicative or aorist infinitive. The source Greek remains unchanged.

**Evidence:** [Xenophon, Apology, Marchant 1921 Greek text, Perseus XML](https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/master/data/tlg0032/tlg005/tlg0032.tlg005.perseus-grc2.xml).

**Dependencies:** The parser-to-display mapping and reader notes, not the ancient surface text; preserve original source features separately for provenance. Audit all 33 labels, not just the four examples.

### A26 — Parse γειναμένοις under γείνομαι

**Confirmed; High.** Apology §20. Lemma / contextual meaning.

**Locator:** `apology-reader-data.js → section 20, word 18 (one-based)`.

**Current:** γειναμένοις → γίγνομαι, become / happen

**Proposed:** γειναμένοις → γείνομαι, “those who begot you,” i.e. your parents; aorist middle participle dative masculine plural

Smyth distinguishes γείνομαι and specifically notes this parent participle in Xenophon. The spelling is not a faulty γιγνομαι form to normalize.

**Evidence:** [Smyth, verb appendix, γίγνομαι / γείνομαι](https://grammars.alpheios.net/smyth/xhtml/ppg.html), [Xenophon, Apology, Marchant 1921 Greek text, Perseus XML](https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/master/data/tlg0032/tlg005/tlg0032.tlg005.perseus-grc2.xml).

**Dependencies:** Word record lemma, gloss, morphology and related-word links if lemma-based. Preserve γειναμένοις in the text.

### A27 — Correct the person/number of ἡμῶν

**Confirmed; High.** Apology §29. Gloss / morphology.

**Locator:** `apology-reader-data.js → section 29, word 50`.

**Current:** ὁπότερος ἡμῶν; ἡμῶν glossed my / of me

**Proposed:** ἡμῶν = of us / of the two of us

The form is genitive first-person plural, and the comparison is between two people. This is a factual gloss error, not a textual variant.

**Evidence:** [Xenophon, Apology, Marchant 1921 Greek text, Perseus XML](https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/master/data/tlg0032/tlg005/tlg0032.tlg005.perseus-grc2.xml).

**Dependencies:** Contextual gloss only; leave legitimate “of us” entries and the ancient text intact.

### A28 — Replace generic reader glosses with the contextual sense

**Confirmed; High.** Apology §§18, 20, 32, 33. Lexical / voice / comparison.

**Locator:** `apology-reader-data.js → section 18 word 32; section 20 words 14–15, 36, 39, 55–56, 83, 97; section 32 word 12; section 33 word 16`.

**Current:** ἀγορᾶς: assembly of the people; πείθεσθαι/πείθονται: persuade; μᾶλλον: very; ἡγῆσθε: to lead; συμφέρει: to bring together; κρεῖττον: strong, mighty

**Proposed:** ἀγορᾶς: marketplace; πείθεσθαι/πείθονται: obey / are persuaded (in context); μᾶλλον: more/rather (paired with ἤ, than); ἡγῆσθε: you consider/judge; συμφέρει: it is advantageous; κρεῖττον: better

Context, voice and comparative morphology determine these senses. Generic lemma glosses obscure Socrates’ argument. Treat these as sampled annotation findings; the remaining word-by-word annotations still need review.

**Evidence:** [Xenophon, Apology, Marchant 1921 Greek text, Perseus XML](https://raw.githubusercontent.com/PerseusDL/canonical-greekLit/master/data/tlg0032/tlg005/tlg0032.tlg005.perseus-grc2.xml).

**Dependencies:** Only the specified contextual records. Retain legitimate other senses in other contexts; do not globally replace a lemma’s gloss. Consider linking comparative κρεῖττον to κρείττων while retaining historical stem provenance.

### A29 — Prevent an erroneous model from automatically passing grading

**Confirmed; High.** Translation grading. Assessment / acceptance policy.

**Locator:** `netlify/functions/_shared/translation-rubric.mts → gradeTranslation; answer-key.mts → quickTranslation`.

**Current:** Exact normalized model match can pass even when evaluation.meaningCorrect is false. The current φυλάσσει model is one such accepted reference.

**Proposed:** Correct the private models first; record an explicit Classical Attic policy and a separate usage hint/model correction. Version the content and relevant grading cache.

A local, non-network gradeTranslation probe confirmed passed:true with an exact model and meaningCorrect:false. A prompt alone cannot repair authoritative bad model data. The correctedGreek field is contractually limited to diacritics while preserving letters/order: do not use it to change σσ to ττ.

**Evidence:** directly inspected course source / answer-key behavior; this finding does not depend on a disputed dialect attribution.

**Dependencies:** Private banks + base/list rubrics + exact-match policy tests + revision/cache identity. Keep valid alternative Attic answers acceptable; preserve student answers/attempts and existing accent-tolerance rules.

### A30 — Make the vocabulary-practice distractor unambiguously wrong

**Confirmed; High.** Module I review / Lesson 11. Assessment / distractor.

**Locator:** `content/module-1-review.json → module-1-practice-l11-7 and originating vocabulary question`.

**Current:** πορεύομαι: “come, go” marked false; “travel, go” marked true

**Proposed:** Replace false “come, go” with a clearly distinct option, e.g. “receive, accept.”

The two options overlap on the valid meaning “go.” A student should not lose credit for selecting a correct component of the verb’s meaning. This is a distractor design issue; intentionally wrong inflections elsewhere remain legitimate when explained.

**Evidence:** directly inspected course source / answer-key behavior; this finding does not depend on a disputed dialect attribution.

**Dependencies:** Lesson 11 vocabulary-practice source and copied Module I review item, key/feedback, lesson 12 published activities; preserve question IDs and version the assessment.

### U01 — Review the future infinitive after ἐθέλει

**Unresolved; Medium.** Lesson 40. Uncertain idiom.

**Locator:** `lesson-40.reading.paragraphs[3].greek (text locator)`.

**Current:** οὐ γὰρ ἄλλο τι ποιήσειν ἐθέλει ἢ κατὰ τὸν νόμον.

**Proposed:** Optional ordinary course wording: οὐ γὰρ ἄλλο τι ποιεῖν ἐθέλει ἢ κατὰ τὸν νόμον. Or restore a reporting verb if indirect discourse is intended.

Smyth §1998 makes present/aorist infinitives usual after will/desire but explicitly acknowledges future exceptions. The ancient reporting context must not be mistaken for the composed ἐθέλει sentence. Do not call this categorically impossible Attic.

**Evidence:** [Smyth §§1972, 1985b, 1998](https://services.perseids.org/sg/body.1_div1.4_div2.21.html).

**Dependencies:** No mechanical edit. Resolve the usage question first, then trace any accepted rewording through the sources and current database fields listed in occurrences.csv.

### U02 — Check the semantic period of “has significance”

**Unresolved; Medium.** Lesson 40. Uncertain lexical meaning.

**Locator:** `lesson-40.reading → σημασίαν`.

**Current:** ἔχει σημασίαν

**Proposed:** Pending specialist verification; a conservative rephrasing can use διαφέρει or οὐ μικρόν ἐστιν with the intended proposition.

LSJ records Classical “indication” and later “signification”; that does not by itself settle this abstract importance idiom. Do not label the noun itself non-Classical.

**Evidence:** [LSJ, σημασία](https://cld.bbaw.de/lemma/grc/σημασία).

**Dependencies:** No mechanical edit. Resolve the usage question first, then trace any accepted rewording through the sources and current database fields listed in occurrences.csv.

### U03 — Check reader terminology against the period standard

**Unresolved; Open.** Late lessons, metatext. Uncertain lexical register.

**Locator:** `Module III/IV reading sources and current readings`.

**Current:** ὁ ἀναγνώστης

**Proposed:** If necessary for strict period composition, use ὁ ἀναγιγνώσκων; no correction authorized by this finding alone.

The present source checks did not establish sufficiently precise fifth-/fourth-century prose evidence for this noun in this intended sense. Lack of a successful lookup is not evidence of invalidity.

**Evidence:** directly inspected course source / answer-key behavior; this finding does not depend on a disputed dialect attribution.

**Dependencies:** No mechanical edit. Resolve the usage question first, then trace any accepted rewording through the sources and current database fields listed in occurrences.csv.

## Investigated forms to preserve

| Form / case | Decision and reason |
|---|---|
| σσ in proper names: Παρνασσός, Κολοσσαί, Τισσαφέρνης | Preserve. The lexical/proper-name history controls; the φυλάττω decision does not license a global consonant replacement. |
| ρσ alongside ρρ | Preserve attested Xenophontic alternatives and morphology. Smyth §79 explicitly allows both in Xenophon; dative plural and suffix boundaries are separate cases. |
| γεγένημαι; ἐγενόμην | Preserve legitimate principal parts; the objection concerns the unmarked status of ἐγενήθην as a core prose form. |
| βλέψομαι | Preserve a legitimate future; do not discard it with the later perfect/passive material. |
| ἡσυχώτερον | Preserve pending no further contrary context. The comparative has ancient support; improve “quiet” to “more quietly,” rather than declaring the form impossible by a mechanical lemma rule. |
| πλείω | Preserve as a legitimate contracted comparative where its case fits; repair the Lesson 46 complement construction. |
| κεῖμαι | Preserve and explain its state/result meaning; do not invent κέκειμαι or call every κεῖμαι morphology perfect. |
| αὑτοῦ in the Xenophon quotation | Preserve the authentic reflexive/crasis spelling; the missing governing clause is the issue. |
| Apology γειναμένοις and bracketed words | Preserve ancient surface text and editorial brackets. Correct its lemma/gloss, not its spelling. |
| Reader lexical headwords such as διαπράσσω, ἡσσάομαι | A pan-dialectal dictionary lemma is not running prose. An Attic display alias may help, while preserving underlying lexical identifiers. |
| Singular ἰδέ versus plural ἴδετε | Preserve the different accent patterns; only the incorrectly accented singular model is A20. |
| Accusative with ἀκούω reporting information | Do not blanket-convert. Determine personal sound-source, thing heard and supplementary report construction in context. |
| Future infinitive after will/desire | Mark U01 for review; Smyth records exceptions. Do not claim a universal prohibition. |
| Wrong forms in distractors | Preserve when deliberately wrong and correctly explained. Correct keys, ambiguous options or misleading explanations rather than erasing the diagnostic contrast. |

Support: [Smyth §§78–79](https://www.ccel.org/s/smyth/grammar/html/smyth_1d_uni.htm), [LSJ βλέπω](https://atlas.perseus.tufts.edu/dictionaries/entry/urn:cite2:scaife-viewer:dictionaries.v1:lsj-n20097/), [the ἥσυχος/ἡσύχιος investigation](https://atticism.eu/corpus/item/view?id=f0c6de6d-bb98-4204-8fba-6aed2073d9c7), [Smyth case constructions](https://services.perseids.org/sg/body.1_div1.4_div2.18.html), [Smyth infinitives](https://services.perseids.org/sg/body.1_div1.4_div2.21.html), and the Greek source texts cited in the findings. These are scoped decisions, not a whitelist for every possible use of the forms.

## Proposed correction batches

No batch has been applied.

1. **Core data and acceptance (A01, A07, A09, A29):** repair the recurrent Attic family, false principal part, vowel/iota identity collision and private model acceptance data. Check the exact before/after strings above in both translation directions. Regenerate vocabulary, then synchronize the corresponding override/published-block fields and relational rows. Version the corrected activities and grading references before clearing only obsolete content-derived caches. Preserve attempts, grades and stable IDs.
2. **Course prose and reference period (A02–A06, A12–A16):** correct the quoted sentence-level proposals, annotate period limitations in principal parts, update glosses and English models to match. Require the proposed replacement to stay within each lesson’s taught or gloss-supported grammar. Conservative register choices should be recorded as editorial choices, not fabricated “ungrammatical” diagnoses.
3. **Lexical and orthographic teaching (A08, A10–A11, A17–A21, A23–A24, A30):** edit generator / lexical overrides first, then check output lists, flashcards, question explanations and database fields. Confirm that each assessment has a unique best answer. Keep dictionary lemma meanings separate from reading-form translations.
4. **Reader and quotation (A22, A25–A28):** leave the Apology text intact; repair annotations and the feature-display mapping. Have the home quotation bitmap and accessible text updated together after selecting exact quotation versus labeled adaptation. Re-collate the preserved Greek text after any annotation generation.
5. **Resolve U01–U03 and finish remaining contextual review:** do not apply speculative substitutions. Complete the untouched assessment/feedback/gloss records and media checks, including embedded quotations, before any “entire course verified” claim.

For each future release: retain a before snapshot; edit the owning source; regenerate in a controlled copy; inspect the diff for unrelated changes; add a new content migration or narrowly scoped administrative update; verify all 48 assembled responses and selected rendered pages; compare required vocab, glosses, cards and model answers by lemma/form and stable IDs. Published blocks and legacy overrides must not disagree on a changed field. A build that passes is not linguistic verification.

## Prevention: authoring and AI-grading policy

Proposed authoring instruction:

> Compose ordinary instructional Greek in fifth- or fourth-century BCE Attic prose, taking Xenophon as the primary model. Check the precise form, meaning, period and construction. Prefer the Attic φυλάττω family in course compositions. Do not infer period from a dictionary headword or normalize all σσ/ρσ mechanically. Preserve exact ancient quotations, proper names, poetry and supported textual variants with a source and explanatory note. Label adaptations. Match the lesson’s taught grammar; supply a gloss for exposure outside it. Keep contextual gloss, dictionary citation, morphology and principal parts distinct. Mark uncertain usage for review rather than inventing an attestation.

Proposed grading addition (base and list rubrics):

> Evaluate meaning and the course’s Classical Attic production target separately. Accept accurate alternative Attic wording and documented equivalent constructions. If a learner uses another period’s ordinary form where the task requires course Attic, give a concise usage hint and the appropriate Attic model through the supported explanatory fields. Do not rewrite consonants, words or word order in correctedGreek: that field remains restricted to its existing diacritic-only contract. Do not label authentic quotations or legitimate alternatives wrong. If the supplied reference itself conflicts with this policy, flag the reference for review rather than treating model identity as scholarly proof.

Do not silently change the existing pass/fail policy for ordinary accents or rough breathings as part of a linguistic content repair. Any new dialect-specific score criterion needs an explicit product decision; feedback can explain the target without conflating meaning with spelling.

Focused regression checks should cover the confirmed problems: approved φυλάττω running-text/model forms with exceptions for aliases/quotations/distractors; τίθημι τέθειμαι and κεῖμαι note; Classical labels on limited principal parts; κοινή versus κοινῇ identity; ἐκεῖ part of speech; Πρόξενος / Προξένου; πέπεισμαι; singular ἰδέ / connected ἰδὲ versus plural ἴδετε; impersonal δεῖ and δέομαι examples; source-specific personal-listening cases; unambiguous παιδεία and πορεύομαι options; module word-study root claims; perfect annotation mapping; γειναμένοις and ἡμῶν reader glosses. Exact-model and valid-alternative tests must check both individual and list grading paths. Candidate pattern checks should require documented exceptions, not act as automatic Greek translators.

## Completed coverage and remaining uncertainties

Completed: all 48 main readings and defined grammar-teaching material; current reconciled required vocabulary; required translation model Greek; shared paradigm/principal-part data; read-only production assembly/inventory and all 48 public endpoints; all 34 Apology sections collated at Greek-token level; the listed confirmed issues traced through source/derived/database/live matches. The initial 369 text-source hashes are unchanged; only this audit documentation was added.

Remaining: independent contextual review of every assessment choice, key, accepted alternative, hint and feedback string; every reading gloss and every Apology annotation/translation/link; remaining captions and embedded image/document/archive Greek; audio; all embedded exact quotations; and U01–U03. External unpublished documents and archived QA branches were not part of the current production review. Current live behavior can drift after the snapshot. **The entire course is not yet linguistically certified.**
