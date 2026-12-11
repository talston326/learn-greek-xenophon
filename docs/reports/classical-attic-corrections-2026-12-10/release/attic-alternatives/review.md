# Revised Attic alternatives release for review

December 10, 2026. The three requested usages have been replaced throughout the active course sources and derived material. **Nothing was deployed, no production database was written, and the existing Neon rehearsal branch was left unchanged.** The canonical Git checkout is also unchanged.

This is the current review candidate. It supersedes the earlier release patches and 96-row content SQL for a future release. Earlier audit, drift and Neon rehearsal files remain frozen evidence of that earlier candidate; their successful rehearsal does not certify this revised SQL.

## Corrections and evidence

| Usage | Revised course wording | Scope and teaching decision |
|---|---|---|
| Importance idiom | τὸ χωρὶς ἕκαστον κρίνειν πολὺ διαφέρει | Lesson 40: “Trying each person separately makes a great difference.” Retains the articular infinitive; removes the unverified importance complement. |
| Reader noun | ὁ ἀναγιγνώσκων; τοῦ ἀναγιγνώσκοντος; τὸν ἀναγιγνώσκοντα | All ten reading occurrences in Lessons 40, 41, 42, 47 and 48. Each governing case checked; first gloss explains the present active participle. |
| Taking counsel | Οἱ Ἕλληνες ἐβουλεύοντο περὶ τῆς σωτηρίας | Lesson 21: “The Greeks were deliberating about survival.” Explicitly glossed as imperfect middle background action. Word study, meaning question, distractors and every feedback copy agree. |
| Related infinitive | δεῖ πάλιν βουλεύεσθαι | Lesson 22: “They must deliberate again.” Present middle infinitive explicitly supported. |
| Second-aorist exercise formerly using the counsel idiom | οἱ στρατιῶται τὰ δῶρα ἔλαβον | Lesson 21 grammar example and its private translation model: “The soldiers took the gifts.” Preserves the lesson’s second-aorist objective with literal λαμβάνω. |

These are conservative editorial choices requested by the user. The research did not prove every old expression categorically impossible in all Classical contexts. The new sentences remain labeled course compositions; they are not presented as verbatim ancient quotations.

The construction with διαφέρει is supported by [Xenophon, Oeconomicus 20.16–17](https://scriptura.si/works/xenophon-economics/20/) and the Classical senses in [LSJ διαφέρω](https://cld.bbaw.de/lemma/grc/διαφέρω). The reading sense of ἀναγιγνώσκω is explicit in [Plato, Parmenides 127c–d, Burnet edition](https://beta.perseus.tufts.edu/urn:cts:greekLit:tlg0059.tlg009.perseus-grc2:127/); article-plus-participle syntax is documented by [Smyth §1153b](https://grammars.alpheios.net/smyth/xhtml/body.1_div1.4_div2.16.html). Xenophon uses οἱ Ἕλληνες ἐβουλεύοντο in [Anabasis 2.3.21](https://www.tha.de/~harsch/graeca/Chronologia/S_ante04/Xenophon/xen_ana2.html). These passages establish vocabulary and constructions, not the verbatim attestation of the new course sentences. Further distinctions appear in the [research dispositions](../../uncertainties-and-evidence.md).

## Synchronization and coverage

There are [36 reviewed lesson-content leaf changes](source-content-changes.json) across seven lessons, plus the synchronized private model and vocabulary disposition. The affected sources, generated lesson JSON, browser fallback, word study, exercises, keys, feedback, glosses and English translations agree. Rebuilding the 16 lessons owned by the two affected generators reproduces the complete lesson objects; the only byte differences are preexisting JSON key order in unchanged Lessons 23–24. See [generator verification](generator-check.json).

The reading-based introduction of βουλή moves from Lesson 21 to its actual council occurrence in Lesson 43. An exact reading-form override selects βουλὴν, “the council,” and prevents a stem match to the different noun βουλευταί. All raw vocabulary entries and practice cards/questions remain. All **688** required reading cards still match their readings and browser/server vocabulary agrees.

All **6,838** existing assessment question IDs, key positions and scoring metadata remain fixed. All **812** private model IDs and revisions remain fixed. No scoring functions, accent tolerance, completion policy or learner records change. Valid alternative Attic answers remain acceptable through the existing grading policy; the revised model changes its content-based cache identity without changing historical grades or completion revisions.

The **2,000** authentic Apology Greek tokens are unchanged. The metatextual reader expressions in the lesson adaptations were changed; the authentic reader was not rewritten. Active lesson readings have no recorded reading audio to regenerate. The earlier limitation on listening to the 67 separate local recordings and platform speech synthesis remains.

The [current coverage checklist](../../coverage-checklist.md), [coverage matrix](../../coverage.csv), [correction log](../../correction-log.json) and [authoring standard](../../../../classical-attic-authoring-standard.md) are updated. Historical audit and superseded migration text are retained separately.

## Source patch review

Use [canonical-based.patch](canonical-based.patch), prepared against canonical commit `fd9d320993bee2d9b559099db6211d6da690529a`. It contains **104 source files**, including the newly affected Module II generator. There are 21 source-file changes relative to the previous proved review candidate.

`git apply --check` passes against that checkout. Applying the patch to isolated canonical preimages reproduces all recorded after hashes. The complete lesson delta matches the reviewed 36 paths, every non-package candidate file equals the corrected working source, and the earlier canonical-preservation proof is retained. The package preserves the canonical `0049_audited_module_3_4_readings.sql` command and both audited-reading maintenance commands. Running `sync:audited-readings` in the isolated candidate leaves all corrected data bytes unchanged. `npm run verify:attic` also passes there.

Evidence: [patch validation](canonical-patch-validation.json), [source hashes](canonical-changed-files.json), [semantic preservation](canonical-semantic-proof.json), and [maintained command check](canonical-existing-authoring-command.json). The canonical checkout has not been patched, committed or pushed.

## Database preparation and drift

The revised [row plan](database-row-plan.json) and [0051 candidate SQL](0051_reviewed_classical_attic_content.sql) consolidate the earlier corrections and this follow-up:

| Table | Rows |
|---|---:|
| lesson_content_overrides | 28 |
| lesson_content_blocks | 54 |
| readings | 16 |
| reading_glosses | 12 |
| vocabulary_items | 4 |
| **Total** | **114** |

The plan archives 28 prior override versions. It preserves stable row IDs and never updates learner tables. Existing schema migration 0050 is unchanged. This content candidate updates or adds 29 row plans relative to the previous 96-row candidate; raw vocabulary row updates remain the four earlier corrections. New reading-gloss lemmas correctly identify ἀναγιγνώσκω and βουλεύομαι.

[prepare-plan.py](prepare-plan.py) builds the new plan from the preserved original release and captured read-only production baselines. [prepare-preview.mjs](prepare-preview.mjs) builds revised offline API fixtures from the prior actual branch responses, all 36 reviewed changes, current vocabulary and the private-bank public projection. Neither opens a database.

**No fresh production drift check or Neon migration was performed in this follow-up.** The earlier [production drift comparison](../rehearsal/review-report.md) matched the original snapshots on December 10. Exact before/after guards remain in the new SQL and must be freshly checked before a future approved write.

The existing Neon branch contains the earlier 96-row 0051 result. Do not apply this replacement 0051 to it as though it were an incremental migration: the before-state guards intentionally differ. A future authorized rehearsal should clone a fresh isolated branch from current production, or prepare and separately review an incremental plan against the existing rehearsal state.

## Validation

- [Focused language regressions](linguistic-regressions.json): A01–A30, prior additional findings, new constructions/case agreement, correct tense labels, synchronized model, vocabulary identity, absence of disputed expressions in active source and proposed after values, legitimate alternative answers, unchanged Apology.
- [Local PostgreSQL-compatible rehearsal](regression-results.json): all 114 after values, 28 archives, idempotence, concurrent-edit refusal, learner fixture preservation, unchanged IDs/keys/scoring and historical migrations. This is a local PGlite test, not a Neon rehearsal.
- [Affected module and integration checks](test-suite-results.json): Module II, Module IV, vocabulary, dictionary, gloss styling, required translations and AI restoration pass. Live dictionary checking was skipped; provider failures are controlled fixtures, not live provider calls.
- The assembled site builds. [Browser checks](browser/results.json) pass for all 144 lesson pages, 280 available activity screens, 2,000 Apology inspectors, four reader modes and eight mobile layouts. Fixtures preserve canonical metadata and exclude private translation models. No production requests occur.
- [Targeted rendered checks](browser/corrected-passages-results.json) cover all 12 revised reading paragraphs and the affected exercise prompts. Contact sheets for all 48 reading-page viewports, mobile examples, Apology and the corrected passages were visually inspected; no clipped corrected text or layout regression was found.
- [Previous release preservation](previous-release-preservation.json): all 195 earlier release/rehearsal artifacts retain their hashes.

## Review bundle and remaining steps

Download [attic-alternatives-review.zip](attic-alternatives-review.zip). It contains the canonical source updates, patch, SQL, instructor-only review inputs, updated logs and validation evidence. Use [bundle-manifest.json](bundle-manifest.json) to check its entries. **Keep private model banks, database row plans and review fixtures out of the public static bundle.** The site build excludes those files.

Still required before release: review/integrate this candidate, refresh production drift, authorize and run a fresh isolated Neon rehearsal of this exact SQL, then separately approve production writes and deployment. Apply schema 0050 before the revised function code and coordinate content 0051 with the code release. Verify production APIs and rendered lessons afterward.

The old expressions are no longer an unresolved dependency of the active course wording. Their original lexical dating questions are not claimed solved by absence. Audio pronunciation and the previously documented inaccessible/illegible material remain outside certification; this release does not certify the entire course.
