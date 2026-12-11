# Release review, production drift and isolated Neon rehearsal

December 10, 2026. Follow-up authorized by the user after the initial release preparation. **No deployment or production database write was performed. The canonical Git checkout was also left unchanged.**

The migration rehearsal passed. Production content and the checked public assets show no drift from the original audit snapshot. Review found a patch-base integration issue and a test-fixture fidelity issue; both have concrete, validated dispositions below. Use the new [canonical-based patch](canonical-based.patch) for integration with the canonical checkout, rather than forcing the original Documents-baseline patch onto it.

## 1. Release patch review

### R01 — Original patch has a different base from the canonical checkout: resolved in a separate candidate

The original patch exactly reconstructs its 108 recorded source files from the preserved Documents-copy preimages. Its hashes and focused checks pass. However, `git apply --check` against the canonical checkout at `fd9d320993bee2d9b559099db6211d6da690529a` failed in 20 paths: that checkout already contains published reading additions, five files already equal the prepared result, and its package scripts include additional maintained commands.

This is an integration blocker for applying the **original patch directly** to that checkout. No attempt was made to force it or overwrite the checkout.

A [103-file canonical-based patch](canonical-based.patch) was prepared in an isolated directory. It:

- Preserves the existing published reading additions and all other canonical source changes.
- Preserves `sync:audited-readings`, `verify:audited-readings:live`, and the existing `db:migrate` entry for `0049_audited_module_3_4_readings.sql`.
- Resolves the overlapping Lesson 43 paragraph by retaining the complete canonical paragraph and applying only A14's reviewed accusative correction.
- Retains the same validated instructional/runtime data and the same unchanged migration files 0050 and 0051.

Three-way comparison of the complete lesson exports and Module III/IV reading exports proves that the canonical additions are already represented in the validated result. Handwritten fallback code outside generated blocks and the reading-module helpers were separately checked. All merged instructional JSON equals the prepared release; only the package script map additionally preserves the canonical entries.

`git apply --check` passes against the current canonical checkout. Applying the candidate to isolated canonical preimages reconstructs every recorded new hash. `npm run verify:attic` passes in the isolated candidate. Its existing `npm run sync:audited-readings` command also passes and makes no byte changes to the corrected lesson data.

Evidence: [original applicability check](canonical-checkout-readonly.json), [semantic preservation proof](canonical-semantic-proof.json), [candidate patch validation](canonical-patch-validation.json), [candidate file hashes](canonical-changed-files.json), and [existing command check](canonical-existing-authoring-command.json).

### R02 — Hand-built preview fixtures omit canonical metadata/defaults: resolved by branch-backed validation

The real lesson API adds 50 fields/values that differ from the initial hand-built preview fixtures: 44 module labels, three scope strings, one title capitalization and two existing 80% default thresholds. Every one of those values matches the original production API snapshot. They are not new Greek, answer-key or scoring-policy changes.

All 48 responses were therefore assembled through the actual local API handler against the migrated branch and used as a new saved browser fixture set. All 143 applicable override correction paths served correctly; reorganized legacy vocabulary positions were verified separately through the database checks and exact canonical vocabulary arrays for every lesson. All 812 public translation question records omit the private Greek/English reference fields.

The original release artifacts remain preserved. The new branch-backed evidence is in [branch-api-results.json](branch-api-results.json), [fixture difference disposition](fixture-difference-disposition.json), and [branch-public-content.json](branch-public-content.json).

### Review conclusion

No remaining blocking code or SQL defect was found in this review of the canonical-based candidate. The original Documents-baseline patch must not be forced onto the canonical checkout. This conclusion is limited to the reviewed source base and rehearsal; it is not deployment approval or whole-course linguistic certification.

## 2. Production drift check

All production access was read-only. The production target was explicitly pinned to project `steep-art-72994556`, branch `br-hidden-bird-amzomz4b` (`production`), database `neondb`.

| Check | Result |
|---|---|
| All 96 guarded content rows/changed fields | All match the expected pre-release state; none already applied or drifted |
| All lesson overrides | 48 match the original versions/content hashes |
| All content blocks, including metadata | 301 match |
| All relational readings | 48 match |
| All reading glosses | 1,927 match |
| Joined active vocabulary records | 1,061 lesson links match |
| Public lesson API responses | All 48 match the original canonicalized snapshots |
| Captured production JavaScript assets | All seven match their original SHA-256 values |
| Production `content_version` column | Still absent after branch rehearsal |
| Production correction archive note | Zero rows after branch rehearsal |

The inventory comparison includes unchanged content so that a changed/new serving block cannot hide behind matching target rows. Public requests used cache-revalidated GETs. This checks the recorded content fields and seven available asset snapshots; it does not claim to fingerprint every production asset or private deployed function source.

Evidence: [guarded-row comparison](production-drift-before.json), [wide content comparison](wide-drift-comparison.json), [wide content fingerprints](production-wide-content.json), [55 public resource comparisons](production-live-drift.json), and [post-rehearsal production proof](production-unmodified-proof.json).

## 3. Isolated Neon migration rehearsal

Branch: [attic-release-rehearsal-2026-12-10](https://console.neon.tech/app/projects/steep-art-72994556/branches/br-crimson-voice-ammhjr7z), ID `br-crimson-voice-ammhjr7z`, cloned from production. It is neither primary nor default. Testing used its verified direct endpoint, not the production endpoint. The account rejected a custom idle timeout, so the branch uses the account default with a fixed 0.25 CU compute.

The exact reviewed files, verified by SHA-256 before execution, were applied in order:

1. Schema migration 0050: adds `translation_checks.content_version` as `text NOT NULL DEFAULT 'legacy'`, with its comment.
2. Content migration 0051: applies the 96 guarded content updates and archives 26 prior override versions.

PostgreSQL 17.12 rehearsal results:

- All 96 rows match every planned after value.
- All 26 newly archived snapshots match the exact old override content/version values.
- Every existing archived row remains unchanged.
- Counts and server-computed row fingerprints over all 43 public tables were recorded. Stable projections across the other 42 tables match before/after, including every learner table. For target content rows, only the explicitly permitted fields and timestamps are excluded from the invariant projection.
- Existing translation checks preserve their prior data and receive the expected `legacy` value. No checks, receipts, attempts, grades or learner records are removed or regraded.
- Applying **both** migrations again makes no row, timestamp or archive changes.
- A simulated final-row conflict causes the transaction to fail with `Content drift`. Earlier updates and archive inserts roll back atomically. The test fixture changes also roll back, restoring the branch snapshot exactly.
- Schema comparison with production shows only the intended new cache-version column and comment; no other schema changes appear.
- The previously deferred `verify-reading-translation.mjs` integration test passes against this isolated branch. Its synthetic users, future lesson and submissions are cleaned up, and the table fingerprints then again match the post-migration snapshot.

Evidence: [migration results](migration-results.json), [schema diff](schema-diff.json), [table fingerprints before](database-fingerprints-before.json) and [after](database-fingerprints-after.json), [stable projections before](stable-projections-before.json) and [after](stable-projections-after.json), and [database-dependent integration test](reading-translation-integration.json).

Only aggregate fingerprints and schema/content evidence were saved; learner names, credentials and submissions were not exported into these reports. Temporary connection credentials were removed. Existing local environment files were not overwritten. The branch remains available for review.

## 4. Branch-backed assembled course and browser validation

All 48 lesson responses assembled successfully from the migrated branch using the corrected server source. Browser validation used their saved public output with the exact locally built static file bytes; no site was deployed.

- 144 lesson pages and 280 available standard activity screens pass.
- All 2,000 Apology word inspectors and all four reader modes pass.
- Eight mobile layouts, visible image checks and horizontal-overflow checks pass.
- Screenshot contact sheets for all 48 reading-page viewports, eight mobile examples, Apology and the restored home quotation were visually inspected.
- Private translation references remain absent from public question data.

See [browser results](browser/results.json), contact sheets in that folder, and [API checks](branch-api-results.json). Local browser checks and database/API rehearsal do not replace a later verification of the actual deployed site.

## 5. Release steps still remaining

The following are intentionally not performed:

- Apply the canonical-based patch to the canonical checkout or commit/merge it. The candidate is prepared and checked for review; the checkout is unchanged.
- Deploy a preview or production site, change Netlify settings, or make production database writes.
- Make a paid/live AI-provider call. Simulated grading-boundary checks and public-field checks do not prove future provider behavior.
- Resolve U02, U03 or R04 without further evidence, or certify the 67 recordings/platform speech fallback by listening. The prior linguistic/audio limitations remain unchanged.

After source integration/release approval, use the same verified migration files and coordinated schema/content/code release order. Recheck production drift immediately before any approved write. Migration 0050 must precede the new function code; apply guarded 0051 in the approved release window. Production readback and rendered verification remain required afterward.

## Review artifacts

- [Canonical-based patch](canonical-based.patch) — supersedes the original patch for this canonical Git base.
- [Canonical review update bundle](canonical-review-update.zip) — candidate source files plus instructor/developer validation data, SQL and compact review evidence. Keep private reference/row-plan artifacts outside the public static bundle.
- [Original preparation report](../../report.md) — retained as the earlier phase's evidence.

The original `source-update.zip`, original patch and original manifests have not been overwritten. Follow-up evidence is kept in this rehearsal directory.
