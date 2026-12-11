# Review release — Classical Attic corrections

Prepared December 10, 2026. **Nothing in this folder has been applied to production.**

Start with [the report](../report.md), [coverage checklist](../coverage-checklist.md), [A/U log](../correction-log.csv), [additional findings](../additional-findings.json), and [open evidence questions](../uncertainties-and-evidence.md).

## Reviewable files

- `corrections.patch`: unified diff against the preserved start-of-task files, plus newly authored source/test/standard files. It is a review patch, not an instruction to apply blindly to another checkout.
- `changed-files.json`: before/after SHA-256 values and file purposes.
- `source-update.zip`: changed/new source files at their relative paths, migration 0050 and the prepared content SQL/row plan; excludes runtime secrets, node_modules, dist and the historical baseline.
- `database-row-plan.json`: full guarded before/after values for 96 content rows. Contains private reference answers; keep it in the instructor/developer review area, not the public static bundle.
- `0051_reviewed_classical_attic_content.sql`: generated review-only transaction. It is intentionally outside the automatic migrations directory.
- [Schema migration 0050](../../../../db/migrations/0050_translation_content_cache_version.sql): additive cache-version schema change.
- `test-suite-results.json`, `regression-results.json`, `linguistic-regressions.json`, generator check files, and `browser/results.json`: local validation evidence.

[Schema migration 0050](../../../../db/migrations/0050_translation_content_cache_version.sql).

The workspace is a Documents copy without Git. This patch's baseline is the initial content of this workspace; it is not a claim that the separate canonical Code checkout or a remote branch has the same base. Review drift before transferring changes there. Existing unrelated work was retained.

## Local checks

From the course root:

```sh
npm run verify:attic
node scripts/build-site.mjs
npm run verify:attic:browser
```

The browser harness uses a synthetic professor/student session, exact `dist` file bytes fulfilled locally, and `preview-content.json` fixtures reflecting the proposed API content. It does not need a running HTTP server. On this Mac it uses the bundled Playwright runtime and Google Chrome. It performs no production request or database write. Fixture assessment rendering is not a substitute for a later production release smoke check.

The 29 recorded local checks pass. The legacy `verify-reading-translation.mjs` check is excluded from the passing count: it needs an external database and writes synthetic users/records. Run it only against an authorized disposable database/branch, never by supplying production credentials to get a green check.

## Database scope and safeguards

Schema 0050 adds `translation_checks.content_version` with a `legacy` default; it retains existing checks and learner history. Updated grading code requires this column. Activity revisions and completion gates stay unchanged. Cache validity follows private question data plus grading instructions, so old evaluations are not silently reused for corrected references.

Content 0051 updates 26 overrides, 47 published blocks, 11 relational readings, 8 reading glosses and 4 vocabulary rows. It archives all 26 prior override versions. Original keys/IDs and all learner tables are preserved. Existing submissions, attempts, mastery and grades are not recalculated. In particular, the Lesson 34 vocabulary recast preserves its row ID and prior learner history.

Each update locks its target and checks exact old values. If it is already the new value, it is a no-op. If it differs from both expected states, the transaction aborts with `Content drift`; do not remove that protection to force a release. Read the intervening edit and regenerate a reviewed plan. The local PGlite rehearsal tests first application, all new values, archived versions, second-run idempotence, concurrent-change refusal and synthetic learner history preservation.

## Steps remaining before production writes

1. Review the correction patch and research dispositions. Human listening remains necessary for 67 MP3s and the platform speech fallback before a complete pronunciation certification. U02, U03 and R04 remain open without speculative changes. An approval may explicitly accept a limited release while leaving these review items open; it must not convert them into verified claims.
2. Reconcile the Documents working-copy patch with the canonical checkout and current remote work. Check that no private models, row plans or review artifacts enter the public bundle. Do not overwrite existing unrelated changes or run old publication SQL as the correction mechanism.
3. Obtain a fresh read-only production snapshot for every target row and compare the guarded values, not just lesson titles. The reviewed override snapshot matched all 48 starting production versions/hashes when checked; that does not eliminate later drift.
4. After writes are authorized, create/use an isolated Neon branch and rehearse schema 0050 followed by content 0051 there. Run database-dependent tests on that disposable branch, compare learner counts/IDs and unchanged scores, and verify the assembled API response for all 48 lessons. This external branch rehearsal was not performed in the current task because all database writes were reserved for review.
5. Validate a deployment preview with the corrected server functions, static assets and branch database. Confirm exact-model and valid-alternative answers, rough-breathing policy, list feedback, cache misses after content changes, current lesson gates and preserved historical completion. No live AI call was made during this preparation; use controlled provider checks only after authorization.
6. After approval, coordinate the production content/schema and code/static release. Apply 0050 **before** deploying the function that reads/writes `content_version`. Apply the guarded 0051 transaction in the approved release window; deploy the matching generated static bundle and private server files together. Do not delete old checks, attempts or grades to invalidate a cache.
7. Read back all changed database rows and all 48 public lesson responses. Smoke-test rendered changed lessons, vocabulary/cards, forms/principal parts, Apology modes/links and dashboard quotation on desktop/mobile. Record the exact deployment ID and database result. Only then describe these changes as production verified.

## Recovery

The additive cache column can remain if rolling server code back. Prior override content is archived in `lesson_content_versions`; `database-row-plan.json` also contains the before values for every updated content row. If restoration is needed, prepare a new guarded forward restoration using fresh current values and a new override version, preserving both old and release history. Do not decrement versions, delete archive rows, restore a whole production database over learner activity, or replay old content blindly.
