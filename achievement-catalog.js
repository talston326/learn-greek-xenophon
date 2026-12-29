(function (root, factory) {
  const api = factory();

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  }

  root.xenophonAchievements = api;
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  const AWARD_ASSET_BASE = "assets/awards/";

  // Launch inventory for the original mock students only, verified against
  // rendered links. Index 0 covers Unit 0. Index 12 includes the refresher.
  const mockRounds = [4,13,10,10,11,10,11,10,11,11,11,11,12,10,11,11,11,11,11,11,11,11,10,10,11,
    10,10,10,10,10,10,10,10,10,10,10,10,10,10,10,11,10,10,10,12,11,11,10,10];

  function mockDrachmas(slugs) {
    return [...new Set(slugs)].reduce((total, slug) => {
      const index = slug === "intro-1" ? 0 : Number(slug.match(/^lesson-([1-9][0-9]?)$/)?.[1]);
      return total + (mockRounds[index] || 0);
    }, 0);
  }

  // The original practice records contain totals, not individual flashcards
  // or reading submissions. Only use these totals to evaluate awards.
  function mockMedalCredit(seed) {
    return { words: Number(seed.vocabularyMastered) || 0, readings: Number(seed.readingsCompleted) || 0 };
  }

  const AWARDS = [
    ["first-steps", "First Steps", "Bronze-1-First-Steps", "Unit 0", "Master all seven sections of Unit 0."],
    ["first-lesson", "First Lesson", "Bronze-2-First-Lesson", "Lesson 1", "Complete Lesson 1, Xenophon at Home."],
    ["first-translation", "First Translation", "translation", "Both directions", "Finish a full set of Translation Exercises in both directions."],
    ["one-hundred-words-mastered", "100 Greek Words", "words", "Vocabulary", "Mark 100 different Greek words as Know It on vocabulary flashcards. Each dictionary form counts once."],
    ["reader-of-greek", "Reader of Xenophon", "reader", "24 readings", "Submit your English translations of the Greek readings in 24 different lessons. Revisions count once."],
    ["wisdom", "Wisdom", "wisdom", "Σοφία", "Complete Lessons 1–12 and pass the Module I exam."],
    ["courage", "Courage", "courage", "Ἀνδρεία", "Complete Lessons 13–24."],
    ["self-control", "Self-Control", "self-control", "Σωφροσύνη", "Complete Lessons 25–36."],
    ["justice", "Justice", "justice", "Δικαιοσύνη", "Complete Lessons 37–48."],
    ["student-of-socrates", "Student of Socrates", "socrates", "All 48 lessons", "Earn the four silver medals by completing all 48 lessons and the required Module I exam."]
  ];
  const modules = ["Module I", "Module II", "Module III", "Module IV"];
  function getAchievementCatalog() {
    return AWARDS.map(([slug, label, file, caption, description], i) => ({
      slug, label, imageFilename: file + ".webp", caption, description, lockedDescription: description,
      tier: i < 5 ? "bronze" : i < 9 ? "silver" : "gold",
      group: i < 5 ? "Milestone" : modules[i - 5] || "Full course", sortOrder: i
    }));
  }

  function resolveAchievementImagePath(achievement, basePath) {
    const filename = achievement && achievement.imageFilename ? achievement.imageFilename : "";
    return `${basePath || AWARD_ASSET_BASE}${filename}`;
  }

  function normalizeProgressMetrics(progress = {}) {
    const m = { ...progress.metrics, ...progress };
    const done = new Set(m.completedLessons || []);
    if (m.mockMedals) {
      m.vocabularyMastered = Math.max(m.vocabularyMastered || 0, m.mockMedals.words);
      m.readingsSubmitted = Math.max(m.readingsSubmitted || 0, m.mockMedals.readings);
      // Full two-way translation sets begin in Lesson 2.
      m.fullTranslation ||= [...done].some(slug => /^lesson-([2-9]|[1-3][0-9]|4[0-8])$/.test(slug));
    }
    const exam = !!m.moduleOneExamPassed || !!m.passedQuizRevisions?.["lesson-12"]?.includes("module-1-exam-v1");
    const blocks = modules.map((_, i) => {
      const missing = Array.from({ length: 12 }, (_, n) => i * 12 + n + 1)
        .filter(n => !done.has("lesson-" + n));
      return { missing, complete: missing.length === 0 && (i !== 0 || exam || !!m.mockMedals) };
    });
    return { ...m, blocks, fullCourseCompleted: blocks.every(b => b.complete) };
  }

  function meetsCriteria(award, progress) {
    const m = normalizeProgressMetrics(progress);
    switch (award.slug) {
      case "first-steps": return m.unitSections >= 7 || !!m.completedLessons?.includes("intro-1");
      case "first-lesson": return m.completedLessons?.includes("lesson-1") || false;
      case "first-translation": return !!m.fullTranslation;
      case "one-hundred-words-mastered": return m.vocabularyMastered >= 100;
      case "reader-of-greek": return m.readingsSubmitted >= 24;
      case "student-of-socrates": return m.fullCourseCompleted;
      default: return m.blocks[modules.indexOf(award.group)]?.complete || false;
    }
  }

  function computeEarnedAchievements(progress) {
    const dates = progress.earnedAtBySlug || progress.metrics?.earnedAtBySlug || {};
    return getAchievementCatalog().filter(item => meetsCriteria(item, progress))
      .map(item => ({ ...item, earned: true, imagePath: resolveAchievementImagePath(item), earnedAt: dates[item.slug] || null }))
      .sort((a,b) => (Date.parse(b.earnedAt)||0) - (Date.parse(a.earnedAt)||0) || b.sortOrder - a.sortOrder);
  }

  function getLockedAchievements(progressMetrics) {
    const earnedSlugs = new Set(computeEarnedAchievements(progressMetrics).map((achievement) => achievement.slug));

    return getAchievementCatalog()
      .filter((achievement) => !earnedSlugs.has(achievement.slug))
      .map((achievement) => ({
        ...achievement,
        imagePath: resolveAchievementImagePath(achievement),
        earned: false,
        earnedAt: null
      }));
  }

  return {
    AWARD_ASSET_BASE,
    getAchievementCatalog,
    resolveAchievementImagePath,
    computeEarnedAchievements,
    getLockedAchievements,
    mockDrachmas,
    mockMedalCredit,
    normalizeProgressMetrics,
    meetsCriteria
  };
});
