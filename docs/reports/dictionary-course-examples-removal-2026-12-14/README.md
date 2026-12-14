# Remove dictionary course examples — December 14, 2026

At the user’s request, remove the “Examples from the course” section from every full dictionary entry, in both dictionary directions. All other dictionary fields and lesson links remain available. No lesson text, dictionary database content, learner records or grading policy changes are required.

The earlier ἄγει example was incorrectly associated through ὦ, extracted from a periphrastic conjugation such as ἠγμένος ὦ. That source-data matching defect is documented in the active correction log and authoring README. The user superseded the proposal to correct/audit these examples by requesting removal of the entire display section. Historical source associations are retained and must not be reused without contextual review.

Validation: JavaScript syntax, assembled site build, clean diff, and all 713 full-entry browser views passed. Every view omits both the course-example heading and example block. Both dictionary directions, search and selection, back/history navigation, retry, and desktop/mobile layouts passed with no JavaScript errors or learner writes.

Publication follows the existing main-branch Netlify workflow. Commit `a07898ff1b03b65c9f83981bd069885f200855c0` was published as Netlify deploy `6b2021856b33169f5ee6222c`. Live JavaScript bytes match the validated release. The course-example section is absent in 13 representative live entry views, including ἄγει, with both dictionary directions, return/history navigation, retry and desktop/mobile checks passing. No JavaScript errors, database writes or learner writes occurred. See `live-browser.json` and `release.json`.
