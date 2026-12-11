# Approved Classical Attic production release

The user authorized committing, pushing and applying the reviewed corrections to production on December 10, 2026. This release includes all A01–A30 corrections, additional findings B01–B13, and the requested U02/U03/R04 replacements.

## Source integration

The reviewed 104-file patch was integrated into an isolated Git checkout based on `fd9d320993bee2d9b559099db6211d6da690529a`. All instructional and runtime files match their reviewed hashes. Release-only changes update the authoring instruction’s review hold and add `db:migrate:attic`; the exact reviewed 0051 SQL is now also versioned under `db/migrations/`.

The canonical working tree, its preexisting untracked reports, and its environment file are preserved. `npm run verify:attic`, `git diff --check`, and the site build pass in the integrated checkout. Historical migration files remain unchanged.

## Production drift

The fresh [preflight](production-preflight.json) checks all 114 exact guarded before values and the complete recorded override, block, reading, gloss and vocabulary fingerprints. No content drift was found. Remote `main` and the live Netlify release still matched the reviewed base before integration.

## Fresh Neon rehearsal

The new branch `br-jolly-base-amr3pw6r` was cloned from production `br-hidden-bird-amzomz4b`. The [migration results](rehearsal-migration-results.json) verify all 114 after values and 28 exact prior override archives. All 42 stable table projections, 63 existing archived versions and 98 existing translation checks are preserved. [Idempotence and atomic drift refusal](rehearsal-idempotence-and-conflict.json) pass; the simulated conflict occurs after earlier updates and archive inserts, and rollback restores all table fingerprints.

The actual revised local API was then run against the migrated branch for every lesson. [All 48 responses pass](branch-api-results.json), and all 812 public translation records exclude private model fields. One offline fixture omission is [documented separately](fixture-difference-disposition.json): the actual server adds the existing 80% Lesson 2 translation-practice default, which was independently verified in production. This is not a scoring-policy change. Actual branch output is saved for release verification.

## Deployment status

At this preparation checkpoint, production migrations and the Git push are the next steps. Apply additive schema 0050 before the new function code; apply guarded content 0051 in the approved release window. Publish through the existing Netlify Git integration, then verify the production database, APIs and rendered lessons. The final production readback and deployment receipt will be added after those actions complete.

Detailed pre-release artifacts remain in the [review release](../attic-alternatives/review.md). Earlier review packages and screenshots remain local archival evidence; the repository retains the source, SQL and textual validation records needed for the release.

Audio pronunciation and the previously documented inaccessible material remain outside whole-course certification. The text corrections do not certify those media.
