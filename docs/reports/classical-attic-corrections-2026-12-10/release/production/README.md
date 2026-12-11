# Approved Classical Attic production release

The user authorized committing, pushing and applying the reviewed corrections to production on December 10, 2026. This release includes all A01–A30 corrections, additional findings B01–B13, and the requested U02/U03/R04 replacements.

## Source integration

The reviewed 104-file patch was integrated into an isolated Git checkout based on `fd9d320993bee2d9b559099db6211d6da690529a`. At initial integration, all instructional and runtime files matched their reviewed hashes; the subsequent mobile-only CSS/test fix is documented below. Release-only changes update the authoring instruction’s review hold and add `db:migrate:attic`; the exact reviewed 0051 SQL is now also versioned under `db/migrations/`.

The canonical working tree, its preexisting untracked reports, and its environment file are preserved. `npm run verify:attic`, `git diff --check`, and the site build pass in the integrated checkout. Historical migration files remain unchanged.

## Production drift

The fresh [preflight](production-preflight.json) checks all 114 exact guarded before values and the complete recorded override, block, reading, gloss and vocabulary fingerprints. No content drift was found. Remote `main` and the live Netlify release still matched the reviewed base before integration.

## Fresh Neon rehearsal

The new branch `br-jolly-base-amr3pw6r` was cloned from production `br-hidden-bird-amzomz4b`. The [migration results](rehearsal-migration-results.json) verify all 114 after values and 28 exact prior override archives. All 42 stable table projections, 63 existing archived versions and 98 existing translation checks are preserved. [Idempotence and atomic drift refusal](rehearsal-idempotence-and-conflict.json) pass; the simulated conflict occurs after earlier updates and archive inserts, and rollback restores all table fingerprints.

The actual revised local API was then run against the migrated branch for every lesson. [All 48 responses pass](branch-api-results.json), and all 812 public translation records exclude private model fields. One offline fixture omission is [documented separately](fixture-difference-disposition.json): the actual server adds the existing 80% Lesson 2 translation-practice default, which was independently verified in production. This is not a scoring-policy change. Actual branch output is saved for release verification.

## Production deployment and verification

**Released to production.** The linguistic source commit is `c5e6e388240ff7df4c16663867e1b47229f85827`; the final serving commit, including the mobile wrapping fix, is `b3d14c4c6ca11ae8d33c5048c3d646c1c67f8fe5`. Netlify deploy `6b1b4418f4d36aa8a0b6ece0` is ready and was published on December 10, 2026 at 7:30 p.m. EST. See [deployment receipt](deployment.json) and the [live site](https://learn-greek-xenophon.netlify.app).

Both production migrations pass exact readback for all **114** correction rows. The migration adds the cache-version column and archives **28** exact prior override versions. All **42** stable table projections, **63** preexisting archived versions, and **98** preexisting translation checks are preserved. IDs, submissions, attempts, grades, accent tolerance and scoring policy are unchanged. See [migration results](production-migration-results.json) and [final database readback](production-final-readback.json).

The [live verification](live-verification.json) passes all **48** lesson APIs, **9** exact JavaScript/CSS assets, **3** processed HTML pages and **6** private-source exclusions. HTML comparison preserves visible text and structure while allowing Netlify’s hosting comment, attribute order and pretty-URL rewrites. All **812** private translation references remain hidden. The final follow-up changes CSS and browser checks only; the deployed lesson-content and translation-check function digests are identical to the verified linguistic release. Lessons 21, 40 and 48 were additionally read back after that follow-up.

The [live browser checks](browser/results.json) cover **21** affected lesson pages, all **12** revised passages, both exercise prompts and all four Apology reader modes. A subsequent visual inspection found mobile gloss clipping that the document-level overflow check missed. [R06](mobile-wrapping-fix.json) constrains the reading grid and wraps gloss pairs within the existing mobile breakpoint, preserving font sizes and all Greek. The stronger [local regression](mobile-review/browser/results.json) passes element bounds for every one of the **48** lesson readings. The [final live mobile checks](browser/mobile-followup-results.json) pass all seven affected lessons: each reading ends at its 355px container boundary within the 390px viewport, with no clipped reading/gloss elements. The corrected production screenshots for Lessons 40 and 48 were visually inspected.

## Release checklist

- [x] User authorization recorded; no additional production approval remains pending.
- [x] Fresh production drift check and isolated Neon rehearsal of the exact revised migrations.
- [x] Exact before/after guards, prior-version archival, idempotence and atomic drift refusal.
- [x] Commit and push to `main`; existing Netlify Git integration published both releases.
- [x] Production database, API, static assets, private-source exclusions and rendered corrections verified.
- [x] Mobile clipping corrected and covered by stronger regression checks.
- [x] Current correction log and coverage checklist updated; earlier review artifacts preserved.
- [ ] Human listening for the 67 recordings/platform speech fallback and the previously documented inaccessible material. No whole-course pronunciation certification is claimed.

There are no pending deployment or database release steps for these corrections. No paid/live AI-provider grading call was made; controlled grading/cache checks and preservation tests remain the evidence for those boundaries. The rehearsal branch remains available for review.

Detailed pre-release artifacts remain in the [review release](../attic-alternatives/review.md). Earlier review packages and screenshots remain local archival evidence; the repository retains the source, SQL and textual validation records needed for the release.

Audio pronunciation and the previously documented inaccessible material remain outside whole-course certification. The text corrections do not certify those media.
