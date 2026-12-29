# Awards release · December 28, 2026

Production [deploy 6b32fc9f897305873c03e00f](https://app.netlify.com/projects/learn-greek-xenophon/deploys/6b32fc9f897305873c03e00f) published commit `01995b466744a80d609bafa146d31e18da7315dd`. The student [Awards section](https://learn-greek-xenophon.netlify.app/index.html#awards) replaces the XP and level display. Open All 10 for requirements.

[Desktop](dashboard.png) · [Phone](mobile.png) · [Graduation](graduation.png). Screenshots use synthetic students with the production frontend. The graduation example shows that optional bronze milestones do not gate gold.

## Accounting

A completed round earns one permanent drachma, independent of score. Use the round ID for corrections and the existing attempt ID for Translation Exercises. A new round earns another coin. The server derives medals and balances from recorded events, vocabulary confidence and Know It cards, submitted readings, lesson completions and the Module I exam. Local rounds awaiting sync retain their receipt IDs. Old device-wide Unit 0 attempt totals cannot be reliably assigned to individual accounts. Existing account-specific Principal Parts sessions are imported on the dashboard. No historical migrations or grades were changed.

At the December 28 enrollment snapshot, 18 active accounts had the seed marker and a student role only. Mixed-role staff accounts were excluded. Each completed lesson at that snapshot contributes its published practice inventory, including four drills for Unit 0 and the refresher in Lesson 12. Each distinct topic, deck, grammar mode, vocabulary practice set and complete translation set counts once. Separate mock feed entries do not add to this baseline. The initial release applied this assumption to drachmas only. No invented exam passes, translations, grades or activity rows were added. Future rounds count individually.

| Completed through | Drachmas |
|---|---:|
| Before Unit 0 | 0 |
| Unit 0 | 4 |
| Lesson 1 | 17 |
| Lesson 12 | 135 |
| Lesson 24 | 264 |
| Lesson 48 | 509 |

## Verification

- Built the publication directory. All 688 dictionary links resolved. Confirmed the practice inventory against rendered links and activity definitions across 48 lessons.
- Ran `npm run verify:awards`, `npm run verify:module1` and `npm run verify:translation-practice-rollout`. Isolated PostgreSQL tests covered idempotent receipt saves, account separation, medal boundaries, 736 translation checks, retained grades, restarts and previous completion credit.
- Ran `scripts/verify-awards-browser.mjs` against the built site and production assets with API requests intercepted. Checked desktop and mobile, all ten medals, final celebration, flashcards, grammar resubmission, refresher, Unit 0 and Principal Parts. Local inventory mode uses `--inventory`. Playwright and Chrome are required.
- Verified release markers in live HTML and exact JavaScript, CSS and artwork bytes across 26 files combined. Checked all 18 expected balances in the live roster, four drachmas via the designated test account's empty-receipt sync, and a live database-backed Lesson 24 response. No live practice attempt, grading call or learner write was used in release verification.

## Follow-up · Mock student medals

The same 18 student-only accounts now receive medal credit in My awards and in professor previews. First Steps and First Lesson use actual completion. Completing a lesson with two-way Translation Exercises (Lesson 2 onward) also earns First Translation. The vocabulary and reading medals use the higher of the original mock total and the observed total, avoiding double counting.

Each silver requires all 12 lessons in its module. For mock medal display only, completing all of Module I satisfies the Wisdom exam requirement. All four silvers earn Student of Socrates. This projection leaves exam results, access checks, grades, practice balances and stored activity unchanged. The roster check produced 63 bronze, 16 silver and one gold across the 18 accounts.

[Example of a mock graduate with all ten medals](mock-graduate.png)
