# Lesson 1 AI feedback and usage reporting

Published and live-verified December 6, 2026. See `docs/releases/ai-translation-2026-12-06.json` for the deployment and verification record.

## Behavior

- `withLessonOneAI` adds the existing pilot sentence bank to the current published Lesson 1 activities when `translationEnabled` is true. It copies activity arrays, preserves instructor questions and all grammar modes, and deduplicates question IDs. No lesson-content migration is needed. The reading, images, grammar text, and other lessons are untouched.
- Practice retains every original question and uses the pilot's rounds of six original questions plus two translations in each direction. Grammar's Mixed Exercises adds six translations; the final quiz adds four. Existing non-AI grammar modes remain available and submit their mode explicitly.
- Lesson loading and server assessment scoring use the same additive helper. Public responses strip translation reference answers. Final assessment grades still require saved translation receipts belonging to the same user and course.
- `translation-check` uses the Responses API, `store:false`, standard global processing, `gpt-6-luna`, no reasoning tokens requested, and the original translation rubric. Keys and account identities are omitted from prompts. The existing daily limit, monthly allowance, timeout, answer-size limits, and successful-answer cache remain.
- The former model `gpt-4.1-mini-2025-04-14` is scheduled to shut down January 14, 2027. OpenAI lists GPT-6 Luna as its replacement: https://developers.openai.com/api/docs/deprecations .

## Accounting and reporting

Migration `0049_ai_translation_usage.sql` only creates/extends the translation receipt table and adds an index. It does not modify lesson content, grades, settings, or existing receipts.

Each new provider attempt records its model, start time, HTTP status, request/response IDs, input tokens, cached input tokens, cache-write tokens, output tokens, estimated USD cost, and a pricing snapshot. Usage is saved before parsing/grading so a malformed or rejected model answer still contributes its reported usage. Unknown usage remains NULL, including historical receipts and provider failures without token data. Successful cached answers add no new billable request or reservation.

Rates verified December 6, 2026: $0.10 input, $0.01 cached input, $0.125 cache write, and $0.50 output per million tokens. The estimate separates uncached, cached, and cache-write input tokens. Source: https://developers.openai.com/api/docs/models/gpt-6-luna . These are estimates, not an invoice or credit balance.

Administrator navigation and Site Settings link to `ai-usage.html`. The authenticated `POST /api/ai-usage` endpoint returns only the administrator's course aggregates. Students and professors cannot access it. Date filters are inclusive and use UTC, matching existing course limits. Daily and monthly rows reconcile to totals; partial months include only the selected dates. CSV exports both breakdowns. Reports show check attempts, sentences, completion/failure/pending counts, token counts, known estimated costs, unknown costs, and the separate reserved allowance. No student identity or answer text appears in the report.

The report is course-specific. For all activity in the OpenAI project, billing adjustments, taxes, and credits, use https://platform.openai.com/usage . The course report does not query OpenAI's organization-wide Costs API or require an administrative API key.

## Verification completed

- `npm run verify:ai-restoration`: in-memory PostgreSQL through PGlite, using actual migration and reporting SQL; migration applied twice; historical row preservation; immutable/idempotent content additions; private references; cached answer reuse; pause, daily and monthly limits; usage preserved after invalid output; provider 401 handling; administrator and course isolation; UTC day/month/end-date boundaries; empty reports and unknown historical costs.
- Existing `verify:translation-checks`, `verify:module1`, and `verify:lesson1-exercises` passed.
- Browser-asset build and whitespace checks passed.
- Browser preview with simulated responses: report totals and daily/monthly tables, date shortcuts, actual CSV download/content, a translation answer receiving feedback, and preserved Translation Builder mode. No real OpenAI requests were made during these offline checks.
- Read-only production schema check confirmed `translation_checks` and `course_site_settings` with the expected original columns.
- Netlify metadata confirmed `OPENAI_API_KEY` was updated December 6, remains secret, has Functions scope, and has production, preview, branch, and development values. Its value was neither displayed nor validated through an API request.

## Release sequence (completed)

1. Confirm permission to publish. Record the existing production deploy ID and current source revision for rollback.
2. Use the existing database credential securely to apply **only** `db/migrations/0049_ai_translation_usage.sql`. Do not rerun `db:migrate`, `0041`, `0043`, the sentence-bank generator, or old content-publication scripts; they can replay older authored content.
3. Build and deploy the reviewed files with the already-saved `OPENAI_API_KEY`. A new deploy is needed for the replacement key to reach running functions.
4. Check Lesson 1 API counts: the current source questions must remain, with 50 added practice translations, six grammar translations, and four quiz translations. Current expected totals are 300 practice, 16 mixed grammar, and 19 quiz questions; compare with production before publishing if the instructor has edited them meanwhile. Verify the existing grammar modes and reading are unchanged.
5. Run one controlled translation through an authorized course account, confirm feedback, repeat the identical request to confirm cache reuse, and verify one recorded usage receipt and its contribution to daily/monthly totals. Check unauthorized report access and the administrator page. This live step uses a small amount of API credit; record its outcome in the release log.
6. Check OpenAI's project usage separately; provider reporting may lag. Confirm the user-created key has the requested expiration setting in Platform.

If a published application change needs reverting, revert the relevant source commit and deploy the corrected source with the new key. Leave additive accounting columns and receipts intact. If AI alone needs pausing, use the existing Translation checking setting; there is no need to revert lesson content. A failed deployment leaves the previous published version in place.

## Local development

The replacement value has been entered in Netlify's development contexts. Use Netlify's local function runtime (`netlify dev`) for `Netlify.env.get` and the routes. Live local checks use real credits and whichever database is configured: use an isolated development database for test data. Automated checks require no provider key and use no live database. `npm ci` installs the test-only PGlite dependency; `npm run verify:ai-restoration` then runs offline.

## Production verification

Production deploy `6b15f2465adc6b2a3ebf1cd8` was published at 23:40 UTC (6:40 p.m. Eastern) on December 6. GitHub application commit: `5afde3b`. All four changed server functions are deployed. Published JavaScript matches the tested build exactly; Netlify adds its hosting comment and normalizes a link in the HTML.

The live Lesson 1 API returns 300 practice, 16 mixed grammar, and 19 quiz questions. Removing the added pilot questions reproduces every pre-release question in the original order, and all other lesson fields and grammar modes match the pre-release snapshot. All 48 stored lesson overrides and 301 content blocks also match their pre-migration fingerprints after verification.

One provider request checked two correct translations, one in each direction, including Greek with accents omitted and breathings preserved. Both passed. Its 644 input and 123 output tokens produced an estimated cost of $0.0001259. The identical repeated request reused the same receipt and made no second provider request. The live reporting endpoint rejected a non-administrator and returned reconciled daily/monthly totals for the authorized test administrator. The temporary test account was archived, its credentials and roles removed, and its cost receipt retained for accounting. No quiz grades or learner progress were submitted.

The replacement key was validated by this successful live provider request. Its expiration setting remains managed in OpenAI Platform; the connection here could not independently inspect the user-created key's expiration metadata.
