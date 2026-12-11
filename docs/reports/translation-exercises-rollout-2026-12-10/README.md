# Translation Exercises rollout — December 10, 2026

Extend the approved Lesson 2 experience to Lessons 3–48. Each has its own Translation Exercises page: eight Greek-to-English sentences followed by eight English-to-Greek sentences, one sentence revealed at a time, checked answers retained for review, saved drafts, concise feedback with a corrected answer, manual Greek keyboard, and Start Over after the grade is recorded. Grammar Exercises retain their original nontranslation questions and optional practice modes.

## Preservation

- The existing sentence IDs, Greek, English references, vocabulary, scoring functions, accent tolerance and rough-breathing requirements are unchanged. Passing thresholds still come from the course policy.
- Lesson 1 is unchanged. Lesson 2 keeps its deployed revisions, checkpoint kind and lock identity, so its existing saved attempts resume unchanged.
- Every additional lesson scopes checkpoints and receipts to its lesson revision, user and course. Recorded attempts and grades remain present when starting over.
- Previously passed combined exercises and completed lessons retain earned completion credit. This is projected at read time; historical records are not rewritten.
- No schema migration or production data update is necessary. No synthetic learner records or AI-provider calls are made in production verification.
- Source instruction arrays are retained as arrays; the previous mixed-exercise overlay had coerced some to strings. The visible instruction wording is preserved after removing the obsolete instruction to complete translations in Grammar Exercises.

## Validation

- `npm run verify:translation-practice-rollout`: all 46 additional lessons, 736 checks using real local PostgreSQL semantics, server grades, both-page completion gates, read/resume/restart, user/course/lesson isolation, stale attempts, immutable checked answers, historical grade retention, legacy dashboard credit and restoration of an existing Lesson 2 checkpoint. Provider responses are simulated where the existing fast answer matcher defers to meaning judgment.
- `npm run verify:lesson2-practice`: existing Lesson 2 regression, including incorrect answers, accent tolerance, rough breathing, technical failure/retry, failed grades, cache reuse and retained history.
- `npm run verify:required-translations`: all 47 balanced sets, stable existing questions/modes, idempotent projection, hidden reference fields, accent/rough-breathing rules and browser failed-save protection. The former Lesson 3 combined-batch SQL test is replaced by the all-46 lesson list integration above.
- `npm run verify:ai-restoration` and `npm run verify:attic`: passed; existing linguistic and learner-preservation checks remain intact.
- `node --experimental-strip-types scripts/verify-translation-practice-api.mjs`: all 48 actual assembled responses from isolated Neon branch `br-jolly-base-amr3pw6r`, with read-only database sessions enforced. Lessons 1–2 are unchanged; all 812 translation questions omit private reference fields. Protected content/scoring source hashes match `baseline.json`.
- Browser checks: every Lesson 3–48 grammar page link and translation page, draft persistence across reload, complete 16-sentence interactions and recorded-grade restoration/restart in Lessons 3, 4, 13 and 48, keyboard behavior, desktop bounds, three mobile layouts and no JavaScript errors. Screenshots of Lesson 3 completion and Lesson 48 mobile were visually inspected. Browser checkpoint/check/grade requests are intercepted; server semantics are covered by the SQL test.
- `production-drift.json`: read-only pre-release comparison of all 48 live lesson responses against the prior verified release.

## Release

Runtime deployment and live verification pending at preparation. Deployment will use the existing main-branch Netlify workflow. Live API/assets and browser verification will be recorded in this directory after publication. No database migration is needed.
