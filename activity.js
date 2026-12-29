(function () {
  const shell = document.querySelector("[data-activity-shell]");
  const params = new URLSearchParams(window.location.search);
  const requestedLesson = params.get("lesson") || "4";
  const lessonSlug = window.xenophonLessonData?.normalizeLessonParam?.(requestedLesson) || normalizeLessonParam(requestedLesson);
  const staticLesson = window.xenophonLessonData?.getLesson(requestedLesson);
  let lesson = staticLesson;
  const activityType = params.get("type") || "vocab-flashcards";
  const topic = params.get("topic") || "";
  let returnTo = params.get("returnTo") || `lesson.html?lesson=${lesson?.number || 4}&page=1`;
  let flashcards = [];
  let practiceRound;
  // Keep the same ID across corrections, double submits and network retries.
  function newRound() { practiceRound = crypto.randomUUID(); }
  newRound();
  let currentCardIndex = 0;
  let flashcardMode = "greek-english";
  let flashcardSessionTotal = 0;
  let reviewedInMode = 0;
  let topicPracticeOffset = 0;
  let topicPracticeQuestions = [];
  const DEFAULT_PRACTICE_BATCH_SIZE = 10;

  if (returnTo.includes("lesson.html") && params.has("page") && !returnTo.includes("page=")) {
    returnTo += `${returnTo.includes("?") ? "&" : "?"}page=${params.get("page")}`;
  }

  if (!shell) {
    return;
  }

  function normalizeLessonParam(value) {
    const raw = String(value || "4").trim().toLowerCase();
    if (/^\d+$/.test(raw)) {
      return `lesson-${raw}`;
    }
    return raw;
  }

  function deepCopy(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function mergeLessonContent(fallback, databaseContent) {
    if (!databaseContent) {
      return fallback;
    }

    if (!fallback) {
      return databaseContent;
    }

    function mergeById(fallbackItems = [], databaseItems = []) {
      const merged = [...databaseItems];
      const existingIds = new Set(merged.map((item) => item?.id || item?.type).filter(Boolean));

      fallbackItems.forEach((item) => {
        const itemId = item?.id || item?.type;
        if (!itemId || !existingIds.has(itemId)) {
          merged.push(item);
        }
      });

      return merged;
    }

    const fallbackActivities = fallback.activities || {};
    const databaseActivities = databaseContent.activities || {};
    const mergedActivities = Object.fromEntries(
      Object.entries({
        ...fallbackActivities,
        ...databaseActivities
      }).map(([key, value]) => {
        const fallbackActivity = fallbackActivities[key] || {};
        const databaseActivity = databaseActivities[key] || value || {};

        return [
          key,
          {
            ...fallbackActivity,
            ...databaseActivity,
            questions: (databaseActivity.authoritative || databaseActivity.revision === 'lesson-1-exercises-v2')
              ? databaseActivity.questions
              : Array.isArray(databaseActivity.questions)
              ? mergeById(fallbackActivity.questions || [], databaseActivity.questions)
              : fallbackActivity.questions,
            modes: (databaseActivity.authoritative || databaseActivity.revision === 'lesson-1-exercises-v2')
              ? databaseActivity.modes
              : Array.isArray(databaseActivity.modes)
              ? mergeById(fallbackActivity.modes || [], databaseActivity.modes)
              : fallbackActivity.modes
          }
        ];
      })
    );

    return {
      ...deepCopy(fallback),
      ...databaseContent,
      banner: {
        ...(fallback.banner || {}),
        ...(databaseContent.banner || {})
      },
      reading: databaseContent.reading || fallback.reading,
      wordStudy: databaseContent.wordStudy || fallback.wordStudy,
      grammar: databaseContent.grammar || fallback.grammar,
      culture: databaseContent.culture || fallback.culture,
      enrichment: databaseContent.enrichment || fallback.enrichment,
      activities: Object.keys(mergedActivities).length ? mergedActivities : fallback.activities,
      pages: databaseContent.pages?.length ? databaseContent.pages : fallback.pages,
      vocabulary: databaseContent.vocabulary !== undefined ? databaseContent.vocabulary : fallback.vocabulary
    };
  }

  async function loadPublishedLessonContent() {
    try {
      const response = await fetch(`/api/lesson-content?slug=${encodeURIComponent(lessonSlug)}`);
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.error || "Lesson content could not be loaded.");
      }

      if (data.content) {
        lesson = window.xenophonVocabulary?.apply(mergeLessonContent(staticLesson, data.content))
          || mergeLessonContent(staticLesson, data.content);
      }
    } catch (error) {
      console.warn("Using static lesson-data.js fallback for activity content.", error);
    }
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function renderStudyText(value, isGreek = false) {
    const escaped = escapeHtml(value);

    if (isGreek) {
      return escaped;
    }

    return escaped.replace(
      /([\u0370-\u03ff\u1f00-\u1fff][\u0370-\u03ff\u1f00-\u1fff\s·,.;:!?()\-]*)/g,
      '<span class="greek-text" lang="grc">$1</span>'
    );
  }

  function titleForActivity() {
    if (!lesson) {
      return "Activity unavailable";
    }

    if (activityType === "topic-practice" && topic) {
      const section = [...(lesson.wordStudy?.blocks || []), ...(lesson.grammar?.sections || [])]
        .find((item) => item.practiceTopic === topic || item.id === topic);
      const topicTitle = section?.title?.replace(/^\d+\.\s*/, "");

      if (topicTitle) {
        return `Practice: ${topicTitle}`;
      }
    }

    return lesson.activities?.[activityType]?.title ||
      window.xenophonLessonData.activityLabels[activityType] ||
      "Lesson Activity";
  }

  function renderShell(content) {
    document.title = `${titleForActivity()} - Learn Greek with Xenophon`;
    const isModuleOneActivity = ["module-review-practice", "module-exam"].includes(activityType);
    shell.innerHTML = `
      <header class="activity-header">
        <div>
          <p class="eyebrow">${isModuleOneActivity ? "Module I" : `Lesson ${escapeHtml(lesson?.number || "")}`}</p>
          <h1>${escapeHtml(titleForActivity())}</h1>
          <p class="muted">${isModuleOneActivity ? "Cumulative review of Lessons 1–12" : escapeHtml(lesson?.sampleNotice || lesson?.scope || "Reusable activity page")}</p>
        </div>
        <a class="activity-return-link" href="${escapeHtml(returnTo)}">${isModuleOneActivity ? "Return to Module 1 Review" : "Exit / Return to Lesson"}</a>
      </header>
      ${content}
    `;
    window.applyGreekTextStyling?.(shell);
  }

  function renderUnavailable() {
    renderShell(`
      <section class="lesson-section">
        <h2>This activity is not available yet.</h2>
        <p class="muted">The reusable shell is ready, but this lesson does not have data for this activity type.</p>
      </section>
    `);
  }

  function renderLoading() {
    renderShell(`
      <section class="lesson-section">
        <p class="muted">Loading activity...</p>
      </section>
    `);
  }

  function getFlashcardSource() {
    if (activityType === "vocab-flashcards") {
      return window.xenophonLessonData.getVocabularyCards(lesson);
    }

    if (activityType === "grammar-flashcards") {
      return lesson.activities["grammar-flashcards"]?.cards || [];
    }

    return [];
  }

  function normalizeFlashcards() {
    newRound();
    flashcards = getFlashcardSource().map((card, index) => ({
      ...card,
      id: `${activityType}-${index}`
    }));
    if (activityType === "vocab-flashcards") {
      flashcards.sort(() => Math.random() - 0.5);
    }
    currentCardIndex = 0;
    reviewedInMode = 0;
    flashcardSessionTotal = flashcards.length;
  }

  function getCardSides(card) {
    if (activityType !== "vocab-flashcards") {
      return { prompt: card.prompt, answer: card.answer, promptGreek: false, answerGreek: false };
    }

    if (flashcardMode === "mixed") {
      card.direction ||= Math.random() > 0.5 ? "greek-english" : "english-greek";
    } else {
      card.direction = flashcardMode;
    }

    const mode = card.direction;

    if (mode === "english-greek") {
      return { prompt: card.english, answer: card.greek, promptGreek: false, answerGreek: true, dictionaryForm: card.dictionaryForm };
    }

    return { prompt: card.greek, answer: card.english, promptGreek: true, answerGreek: false, dictionaryForm: card.dictionaryForm };
  }

  function renderFlashcardStudy(flipped = false) {
    if (!flashcards.length) {
      renderShell(`
        <section class="flashcard-study">
          <h2>All cards are marked Know It.</h2>
          <p class="muted">This session is complete.</p>
          <a class="primary-button" href="${escapeHtml(returnTo)}">Return to Lesson</a>
        </section>
      `);
      return;
    }

    const card = flashcards[currentCardIndex] || flashcards[0];
    const sides = getCardSides(card);
    const currentPosition = Math.min(reviewedInMode + 1, flashcardSessionTotal || flashcards.length);
    renderShell(`
      <section class="flashcard-study" aria-label="Flashcard study session">
        ${activityType === "vocab-flashcards" ? `
          <div class="flashcard-mode" role="group" aria-label="Vocabulary flashcard direction">
            <button type="button" data-flashcard-mode="greek-english" class="${flashcardMode === "greek-english" ? "is-active" : ""}" aria-pressed="${flashcardMode === "greek-english"}">Greek to English</button>
            <button type="button" data-flashcard-mode="english-greek" class="${flashcardMode === "english-greek" ? "is-active" : ""}" aria-pressed="${flashcardMode === "english-greek"}">English to Greek</button>
            <button type="button" data-flashcard-mode="mixed" class="${flashcardMode === "mixed" ? "is-active" : ""}" aria-pressed="${flashcardMode === "mixed"}">Mixed</button>
          </div>
          <p class="flashcard-mode-note">Changing mode restarts and reshuffles this study session.</p>
        ` : ""}
        <div class="flashcard-progress" aria-live="polite">
          <span>Card ${currentPosition} of ${flashcardSessionTotal || flashcards.length}</span>
          <span>Review pile: ${flashcards.length} card${flashcards.length === 1 ? "" : "s"}</span>
        </div>
        <button class="flashcard-card ${flipped ? "is-flipped" : ""}" type="button" data-flashcard-flip aria-label="Flip flashcard">
          <span class="flashcard-card__label">${flipped ? "Answer" : "Prompt"}</span>
          <span class="flashcard-card__text ${flipped && sides.answerGreek ? "greek-text" : !flipped && sides.promptGreek ? "greek-text" : ""}" ${flipped && sides.answerGreek || !flipped && sides.promptGreek ? 'lang="grc"' : ""}>
            ${renderStudyText(flipped ? sides.answer : sides.prompt, flipped ? sides.answerGreek : sides.promptGreek)}
          </span>
          ${flipped && activityType === "vocab-flashcards" && sides.dictionaryForm ? `<span class="flashcard-card__standard">Dictionary form: <span class="greek-text" lang="grc">${escapeHtml(sides.dictionaryForm)}</span></span>` : ""}
          <span class="flashcard-card__hint">${flipped ? "Mark this card below." : "Click or tap to reveal the answer."}</span>
        </button>
        ${flipped ? `
          <div class="flashcard-actions">
            <button class="secondary-button" type="button" data-flashcard-learning>Review Again</button>
            <button class="primary-button" type="button" data-flashcard-known>Know It</button>
          </div>
        ` : ""}
      </section>
    `);
    bindFlashcardControls(flipped);
  }

  function bindFlashcardControls(flipped) {
    shell.querySelectorAll("[data-flashcard-mode]").forEach((button) => {
      button.addEventListener("click", () => {
        flashcardMode = button.dataset.flashcardMode;
        normalizeFlashcards();
        renderFlashcardStudy(false);
      });
    });

    shell.querySelector("[data-flashcard-flip]")?.addEventListener("click", () => {
      renderFlashcardStudy(!flipped);
    });

    shell.querySelector("[data-flashcard-learning]")?.addEventListener("click", () => {
      delete flashcards[currentCardIndex].direction;
      reviewedInMode += 1;
      currentCardIndex = (currentCardIndex + 1) % flashcards.length;
      renderFlashcardStudy(false);
    });

    shell.querySelector("[data-flashcard-known]")?.addEventListener("click", async () => {
      if (!flashcards.length) return;
      if (activityType === "vocab-flashcards") window.xenophonAwards?.known(flashcards[currentCardIndex].dictionaryForm);
      flashcards.splice(currentCardIndex, 1);
      reviewedInMode += 1;
      if (currentCardIndex >= flashcards.length) {
        currentCardIndex = 0;
      }

      if (!flashcards.length) {
        shell.querySelectorAll("button").forEach(button=>button.disabled=true);
        await window.xenophonLessonProgress?.recordActivityResult({
          lessonSlug: lesson.id,
          activityType, practiceRound,
          score: 100,
          passed: true
        });
      }

      renderFlashcardStudy(false);
    });
  }

  function getQuestions() {
    const activity = lesson.activities?.[activityType];
    const questions = activity?.questions || [];
    if (activityType === "topic-practice" && topic) {
      return questions.filter((question) => question.topic === topic);
    }
    return questions;
  }

  function prepareQuestions() {
    const activity = lesson.activities?.[activityType] || {};
    let questions = getQuestions();
    if (questions.some(q => q.type === 'translation')) {
      const existing = questions.filter(q => q.type !== 'translation');
      const translations = questions.filter(q => q.type === 'translation');
      questions = [];
      let offset = 0;
      translations.forEach((q, i) => {
        const next = Math.ceil((i + 1) * existing.length / (translations.length + 1));
        questions.push(...existing.slice(offset, next), q); offset = next;
      });
      questions.push(...existing.slice(offset));
    }

    if (!activity.randomizeChoices && !activity.revision) {
      return questions;
    }

    return questions.map((question) => ({
      ...question,
      choices: shuffleItems(question.choices || [])
    }));
  }

  function getCorrectChoice(question) {
    return question.choices.find((choice) => choice.correct);
  }

  function getChoiceFeedback(question, choice) {
    if (choice.correct) {
      return choice.feedback || "Correct.";
    }

    return choice.feedback ||
      question.explanation ||
      `Not quite. The correct answer is ${getCorrectChoice(question)?.text || "shown in the lesson notes"}.`;
  }

  function shuffleItems(items) {
    const shuffled = [...items];

    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
    }

    return shuffled;
  }

  function shuffleChoices(choices) {
    return shuffleItems(choices);
  }

  function prepareTopicQuestion(question) {
    return {
      ...question,
      choices: shuffleChoices(question.choices || [])
    };
  }

  function getTopicPracticeQuestions() {
    if (!topicPracticeQuestions.length) {
      topicPracticeQuestions = lesson.id === 'lesson-1' && lesson.activities?.[activityType]?.translationPerDirection
        ? window.xenophonTranslationExercises.rounds(getQuestions(), shuffleItems)
        : shuffleItems(getQuestions());
    }

    return topicPracticeQuestions;
  }

  function getTopicPracticeInstructions() {
    const activity = lesson.activities?.[activityType];
    if (activityType === "topic-practice" && topic) {
      return activity?.topicInstructions?.[topic] || activity?.instructions || "Answer each one correctly to continue.";
    }
    return activity?.instructions || "Answer each one correctly to continue.";
  }

  function renderTopicPractice() {
    const questions = getTopicPracticeQuestions();

    if (!questions.length) {
      renderUnavailable();
      return;
    }

    const batchSize = Number(lesson.activities?.[activityType]?.roundSize) || DEFAULT_PRACTICE_BATCH_SIZE;
    const currentQuestions = questions
      .slice(topicPracticeOffset, topicPracticeOffset + batchSize)
      .map(prepareTopicQuestion);
    const start = topicPracticeOffset + 1;
    const end = topicPracticeOffset + currentQuestions.length;

    renderShell(`
      <section class="topic-practice-session" aria-label="Topic practice session">
        <div class="topic-practice-progress" aria-live="polite">
          <span>Round ${Math.floor(topicPracticeOffset / batchSize) + 1} of ${Math.ceil(questions.length / batchSize)} · Questions ${start}-${end} of ${questions.length}</span>
          <span>${escapeHtml(getTopicPracticeInstructions())}</span>
        </div>
        <div class="topic-practice-list">
          ${currentQuestions.map((question, questionIndex) => `
            <fieldset class="quiz-question topic-practice-question" data-topic-question="${questionIndex}">
              <legend>${escapeHtml(question.prompt)}</legend>
              ${question.type === 'translation' ? window.xenophonTranslationExercises.render(question, questionIndex, true) : `<div class="quiz-choice-list">
                ${question.choices.map((choice, choiceIndex) => `
                  <label data-topic-choice="${choiceIndex}">
                    <input type="radio" name="topic-question-${questionIndex}" value="${choiceIndex}">
                    <span class="topic-choice-status" aria-hidden="true"></span>
                    <span>${escapeHtml(choice.text)}</span>
                  </label>
                `).join("")}
              </div>`}
              <p class="topic-choice-feedback" data-topic-feedback aria-live="polite"></p>
            </fieldset>
          `).join("")}
        </div>
        <div class="activity-submit-row topic-practice-actions">
          <button class="primary-button" type="button" data-topic-continue disabled>${end >= questions.length ? "Finish practice" : "Continue practice"}</button>
          <a class="secondary-button" href="${escapeHtml(returnTo)}">Stop practice and return to lesson</a>
        </div>
      </section>
    `);
    bindTopicPractice(currentQuestions, questions.length, batchSize);
  }

  function updateTopicContinueState() {
    const questions = [...shell.querySelectorAll("[data-topic-question]")];
    const allCorrect = questions.length > 0 && questions.every((questionEl) => questionEl.dataset.correct === "true");
    const continueButton = shell.querySelector("[data-topic-continue]");

    if (continueButton) {
      continueButton.disabled = !allCorrect;
    }
  }

  function bindTopicPractice(currentQuestions, totalQuestions, batchSize) {
    shell.querySelectorAll("[data-topic-question]").forEach((questionEl) => {
      const questionIndex = Number(questionEl.dataset.topicQuestion);
      const question = currentQuestions[questionIndex];

      if (question.type === 'translation') {
        const input = questionEl.querySelector('[data-translation-answer]');
        const feedback = questionEl.querySelector('[data-translation-feedback]');
        let checking = false;
        input.addEventListener('input', () => { questionEl.dataset.correct = 'false'; feedback.textContent = ''; updateTopicContinueState(); });
        input.addEventListener('keydown', (event) => {
          if (event.key !== 'Enter' || event.shiftKey || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
          event.preventDefault();
          if (!event.repeat && !checking && !input.readOnly) checkAnswer();
        });
        async function checkAnswer() {
          if (checking || input.readOnly) return;
          if (!input.reportValidity() || !input.value.trim()) return;
          const text = input.value;
          checking = true; input.readOnly = true; questionEl.setAttribute('aria-busy', 'true'); feedback.textContent = 'Checking your translation…';
          try {
            const data = await window.xenophonTranslationExercises.check(activityType, lesson.activities[activityType].translationRevision, [{ questionId: question.id, text }]);
            if (input.value !== text) {
              questionEl.dataset.correct = 'false';
              feedback.textContent = 'Your answer changed. Press Return to check the current translation.';
            } else {
              questionEl.dataset.correct = String(data.results[0].passed);
              window.xenophonTranslationExercises.feedback(feedback, data.results[0]);
            }
          } catch (error) { questionEl.dataset.correct = 'false'; feedback.textContent = error.message; }
          finally { checking = false; input.readOnly = false; questionEl.removeAttribute('aria-busy'); updateTopicContinueState(); }
        }
        return;
      }

      questionEl.querySelectorAll("input[type='radio']").forEach((input) => {
        input.addEventListener("change", () => {
          const choiceIndex = Number(input.value);
          const choice = question.choices[choiceIndex];
          const feedback = questionEl.querySelector("[data-topic-feedback]");

          questionEl.dataset.correct = String(Boolean(choice.correct));
          questionEl.querySelectorAll("[data-topic-choice]").forEach((label) => {
            label.classList.remove("is-correct", "is-wrong");
            label.querySelector(".topic-choice-status").textContent = "";
          });

          const selectedLabel = questionEl.querySelector(`[data-topic-choice="${choiceIndex}"]`);
          selectedLabel?.classList.add(choice.correct ? "is-correct" : "is-wrong");
          const status = selectedLabel?.querySelector(".topic-choice-status");
          if (status) {
            status.textContent = choice.correct ? "✓" : "×";
          }

          if (feedback) {
            feedback.textContent = getChoiceFeedback(question, choice);
            feedback.classList.toggle("is-correct", Boolean(choice.correct));
            feedback.classList.toggle("is-wrong", !choice.correct);
          }

          updateTopicContinueState();
        });
      });
    });

    shell.querySelector("[data-topic-continue]")?.addEventListener("click", async () => {
      const nextOffset = topicPracticeOffset + batchSize;

      if (nextOffset >= totalQuestions) {
        await window.xenophonLessonProgress?.recordActivityResult({
          lessonSlug: lesson.id,
          activityType, practiceRound,
          score: 100,
          passed: true
        });
        renderShell(`
          <section class="flashcard-study">
            <h2>Practice complete.</h2>
            <p class="muted">You answered all ${totalQuestions} questions correctly.</p>
            <a class="primary-button" href="${escapeHtml(returnTo)}">Return to Lesson</a>
          </section>
        `);
        return;
      }

      topicPracticeOffset = nextOffset;
      renderTopicPractice();
      requestAnimationFrame(() => {
        shell.querySelector('.topic-practice-session')?.scrollIntoView({ behavior: 'instant', block: 'start' });
        const firstQuestion = shell.querySelector('[data-topic-question]');
        if (firstQuestion) {
          firstQuestion.tabIndex = -1;
          firstQuestion.focus({ preventScroll: true });
        }
      });
    });

    updateTopicContinueState();
  }

  function renderQuiz() {
    const questions = prepareQuestions();

    if (!questions.length) {
      renderUnavailable();
      return;
    }

    renderShell(`
      <form class="quiz-form" data-quiz-form>
        ${lesson.activities?.[activityType]?.instructions ? `<p>${escapeHtml(lesson.activities[activityType].instructions)}</p>` : ""}
        <div class="activity-question-types">
          <span>${questions.some(q => q.type === 'translation') ? 'Multiple choice and translation' : 'Multiple choice'}</span>
          ${!questions.some(q => q.type === 'translation') && !lesson.activities?.[activityType]?.required && activityType !== "module-review-practice" ? `
          <span>Future-ready: matching</span>
          <span>Future-ready: fill-in-the-blank</span>
          <span>Future-ready: translation builder</span>
          ` : ""}
        </div>
        ${questions.map((question, questionIndex) => `
          <fieldset class="quiz-question">
            <legend>${lesson.activities?.[activityType]?.required ? `${questionIndex + 1}. ` : ""}${question.sourceLesson ? `Lesson ${Number(question.sourceLesson)} · ` : ""}${escapeHtml(question.prompt)}</legend>
            ${question.type === 'translation' ? window.xenophonTranslationExercises.render(question, questionIndex) : `<div class="quiz-choice-list">
              ${question.choices.map((choice, choiceIndex) => `
                <label>
                  <input type="radio" name="question-${questionIndex}" value="${choiceIndex}" required>
                  <span class="topic-choice-status" aria-hidden="true"></span>
                  <span>${escapeHtml(choice.text)}</span>
                </label>
              `).join("")}
            </div>`}
            <p class="topic-choice-feedback" data-quiz-feedback="${questionIndex}" aria-live="polite"></p>
          </fieldset>
        `).join("")}
        <div class="translation-builder" hidden data-translation-builder-placeholder>
          <button type="button">Translation builder placeholder</button>
        </div>
        <div class="activity-submit-row">
          <button class="primary-button" type="submit">${lesson.activities?.[activityType]?.isModuleExam ? "Score Module 1 Exam" : "Submit"}</button>
        </div>
        <p class="activity-result" data-activity-result aria-live="polite"></p>
      </form>
    `);
    bindQuizForm(questions);
  }

  function getGrammarExerciseModes() {
    const activity = lesson.activities?.["grammar-exercises"] || {};
    return [
      {
        type: "multiple-choice",
        title: activity.requiredTranslations ? "Required Exercises" : (activity.questions || []).some(q => q.type === 'translation') ? "Mixed Exercises" : "Multiple Choice",
        questions: activity.questions || []
      },
      ...(activity.modes || []).map(mode => activity.requiredTranslations ? {...mode,title:`${mode.title} (practice)`} : mode)
    ];
  }

  function getActiveGrammarExerciseMode() {
    const modes = getGrammarExerciseModes();
    const requestedMode = params.get("mode") || "multiple-choice";
    return modes.find((mode) => mode.type === requestedMode) || modes[0];
  }

  function renderGrammarExerciseModes(activeMode) {
    const modes = getGrammarExerciseModes();
    const futureModes = lesson.activities?.["grammar-exercises"]?.required || lesson.activities?.['grammar-exercises']?.translationRevision ? [] : [
      ['matching', 'Future-ready: matching'],
      ['fill-in-the-blank', 'Future-ready: fill-in-the-blank'],
      ['translation-builder', 'Future-ready: translation builder']
    ].filter(([type]) => !modes.some(mode => mode.type === type)).map(([,title]) => title);

    return `
      <div class="activity-question-types activity-question-types--buttons" role="group" aria-label="Grammar exercise modes">
        ${modes.map((mode) => `
          <button
            type="button"
            data-grammar-exercise-mode="${escapeHtml(mode.type)}"
            class="${mode.type === activeMode.type ? "is-active" : ""}"
            aria-pressed="${mode.type === activeMode.type}"
          >
            ${escapeHtml(mode.title)}
          </button>
        `).join("")}
        ${futureModes.map((mode) => `<span>${escapeHtml(mode)}</span>`).join("")}
      </div>
    `;
  }

  function bindGrammarExerciseModeControls(activeMode) {
    shell.querySelectorAll("[data-grammar-exercise-mode]").forEach((button) => {
      button.addEventListener("click", () => {
        const nextMode = button.dataset.grammarExerciseMode;
        if (!nextMode || nextMode === activeMode.type) {
          return;
        }

        params.set("mode", nextMode);
        const nextUrl = `${window.location.pathname}?${params.toString()}`;
        window.history.replaceState({}, "", nextUrl);
        renderGrammarExercises();
      });
    });
  }

  function normalizeLabelAnswer(value) {
    const normalized = String(value || "").trim().toUpperCase();
    return ["S", "C", "DO", "LV", "TV", "IV"].includes(normalized) ? normalized : "";
  }

  function renderSentenceLabeling(mode) {
    const labels = mode.labels || [];
    const items = mode.items || [];

    if (!labels.length || !items.length) {
      renderUnavailable();
      return;
    }

    renderShell(`
      <form class="quiz-form sentence-labeling-form" data-sentence-labeling-form>
        ${renderGrammarExerciseModes(mode)}
        <div class="sentence-labeling-intro">
          <p>${escapeHtml(mode.instructions || "Label the function of each marked word or phrase.")}</p>
          <dl class="sentence-labeling-key">
            ${labels.map((label) => `
              <div>
                <dt>${escapeHtml(label.code)}</dt>
                <dd>${escapeHtml(label.meaning)}</dd>
              </div>
            `).join("")}
          </dl>
        </div>
        <div class="sentence-labeling-layout">
          <div class="sentence-labeling-items">
            ${items.map((item, itemIndex) => `
              <fieldset class="quiz-question sentence-labeling-item">
                <legend>Sentence ${itemIndex + 1}</legend>
                <p class="sentence-labeling-full greek-text" lang="grc">${escapeHtml(item.sentence)}</p>
                <div class="sentence-labeling-tokens">
                  ${item.tokens.map((token, tokenIndex) => token.answer ? `
                    <label class="sentence-label-token">
                      <span class="sentence-label-input-wrap">
                        <input
                          type="text"
                          name="sentence-label-${itemIndex}-${tokenIndex}"
                          data-sentence-label-input
                          data-answer="${escapeHtml(token.answer)}"
                          maxlength="2"
                          autocomplete="off"
                          autocapitalize="characters"
                          required
                          aria-label="Sentence ${itemIndex + 1}, label for ${escapeHtml(token.text)}"
                        >
                        <span class="sentence-label-status" aria-hidden="true"></span>
                      </span>
                      <span class="sentence-label-token__text greek-text" lang="grc">${escapeHtml(token.text)}</span>
                      <span class="sentence-label-feedback" data-sentence-label-feedback aria-live="polite"></span>
                    </label>
                  ` : `
                    <span class="sentence-label-token sentence-label-token--plain">
                      <span class="sentence-label-token__text greek-text" lang="grc">${escapeHtml(token.text)}</span>
                    </span>
                  `).join("")}
                </div>
              </fieldset>
            `).join("")}
          </div>
          <aside class="sentence-label-bank" aria-label="Sentence part label bank">
            <h2>Label Bank</h2>
            <div class="sentence-label-bank__buttons">
              ${labels.map((label) => `
                <button type="button" draggable="true" data-label-code="${escapeHtml(label.code)}">
                  <strong>${escapeHtml(label.code)}</strong>
                  <span>${escapeHtml(label.meaning)}</span>
                </button>
              `).join("")}
            </div>
          </aside>
        </div>
        <div class="activity-submit-row">
          <button class="primary-button" type="submit">Submit</button>
        </div>
        <p class="activity-result" data-activity-result aria-live="polite"></p>
      </form>
    `);
    bindGrammarExerciseModeControls(mode);
    bindSentenceLabeling(mode);
  }

  function bindSentenceLabeling(mode) {
    const form = shell.querySelector("[data-sentence-labeling-form]");
    const inputs = [...shell.querySelectorAll("[data-sentence-label-input]")];
    let activeInput = inputs[0] || null;

    function fillInput(input, code) {
      if (!input || !code) {
        return;
      }

      input.value = code;
      input.classList.remove("is-correct", "is-wrong");
      input.focus();
    }

    inputs.forEach((input) => {
      input.addEventListener("focus", () => {
        activeInput = input;
      });

      input.addEventListener("input", () => {
        input.value = input.value.toUpperCase();
        input.classList.remove("is-correct", "is-wrong");
        const token = input.closest(".sentence-label-token");
        const feedback = token?.querySelector("[data-sentence-label-feedback]");
        const status = token?.querySelector(".sentence-label-status");
        if (feedback) {
          feedback.textContent = "";
        }
        if (status) {
          status.textContent = "";
        }
      });

      input.addEventListener("dragover", (event) => {
        event.preventDefault();
      });

      input.addEventListener("drop", (event) => {
        event.preventDefault();
        fillInput(input, normalizeLabelAnswer(event.dataTransfer?.getData("text/plain")));
      });
    });

    shell.querySelectorAll("[data-label-code]").forEach((button) => {
      button.addEventListener("dragstart", (event) => {
        event.dataTransfer?.setData("text/plain", button.dataset.labelCode || "");
      });

      button.addEventListener("click", () => {
        const code = normalizeLabelAnswer(button.dataset.labelCode);
        const target = activeInput && !activeInput.disabled ? activeInput : inputs.find((input) => !input.value) || inputs[0];
        shell.querySelectorAll("[data-label-code]").forEach((labelButton) => {
          labelButton.classList.toggle("is-selected", labelButton === button);
        });
        fillInput(target, code);
      });
    });

    form?.addEventListener("submit", async (event) => {
      event.preventDefault();
      let correct = 0;

      inputs.forEach((input) => {
        const answer = normalizeLabelAnswer(input.dataset.answer);
        const submitted = normalizeLabelAnswer(input.value);
        const token = input.closest(".sentence-label-token");
        const feedback = token?.querySelector("[data-sentence-label-feedback]");
        const status = token?.querySelector(".sentence-label-status");
        const isCorrect = submitted === answer;

        if (isCorrect) {
          correct += 1;
        }

        input.classList.toggle("is-correct", isCorrect);
        input.classList.toggle("is-wrong", !isCorrect);
        if (status) {
          status.textContent = isCorrect ? "✓" : "×";
        }
        if (feedback) {
          feedback.textContent = isCorrect ? "Correct" : `Correct: ${answer}`;
          feedback.classList.toggle("is-correct", isCorrect);
          feedback.classList.toggle("is-wrong", !isCorrect);
        }
      });

      const score = Math.round((correct / inputs.length) * 100);
      const threshold = lesson.activities?.[activityType]?.threshold || 0;
      const passed = threshold ? score >= threshold : true;
      const result = shell.querySelector("[data-activity-result]");

      await window.xenophonLessonProgress?.recordActivityResult({
        lessonSlug: lesson.id,
        activityType: (lesson.activities?.[activityType]?.requiredTranslations || lesson.activities?.[activityType]?.requiredMainExercises) ? 'grammar-mode-practice' : activityType, activityMode:mode.type,
        practiceRound: inputs.every(input=>input.value.trim()) ? practiceRound : "incomplete",
        activityRevision: lesson.activities?.[activityType]?.revision,
        score,
        passed
      });

      if (result) {
        result.innerHTML = passed
          ? `Passed with ${score}%. Review any marked answers above. <a class="primary-button" href="${escapeHtml(returnTo)}">Return to Lesson</a>`
          : `Score: ${score}%. Review the marked answers above, then try again to reach ${threshold || 80}%.`;
      }
    });
  }

  function renderGrammarExercises() {
    newRound();
    const mode = getActiveGrammarExerciseMode();

    if (['matching', 'fill-in-the-blank', 'translation-builder'].includes(mode.type)) {
      window.xenophonGrammarExercises.render({
        shell, mode, renderShell, renderModes: renderGrammarExerciseModes,
        bindModes: bindGrammarExerciseModeControls, shuffle: shuffleItems,
        threshold: lesson.activities['grammar-exercises'].threshold || 80, returnTo,
        recordResult: ({score, passed}) => window.xenophonLessonProgress?.recordActivityResult({
          lessonSlug: lesson.id, activityType: (lesson.activities?.[activityType]?.requiredTranslations || lesson.activities?.[activityType]?.requiredMainExercises) ? 'grammar-mode-practice' : activityType, activityMode:mode.type, practiceRound, activityRevision: lesson.activities[activityType].revision, score, passed
        })
      });
      return;
    }

    if (mode.type === "sentence-labeling") {
      renderSentenceLabeling(mode);
      return;
    }

    renderQuiz();
    const form = shell.querySelector("[data-quiz-form]");
    const existingTypes = form?.querySelector(".activity-question-types");
    if (existingTypes) {
      existingTypes.outerHTML = renderGrammarExerciseModes(mode);
      bindGrammarExerciseModeControls(mode);
    }
  }

  function revealQuizFeedback(form, questions, translationResults = []) {
    questions.forEach((question, questionIndex) => {
      if (question.type === 'translation') {
        const result = translationResults.find(r => r.questionId === question.id);
        if (result) window.xenophonTranslationExercises.feedback(form.querySelector(`[name="question-${questionIndex}"]`).closest('.translation-exercise').querySelector('[data-translation-feedback]'), result);
        return;
      }
      const selectedAnswer = form.querySelector(`input[name="question-${questionIndex}"]:checked`);
      const selectedIndex = selectedAnswer ? Number(selectedAnswer.value) : -1;

      question.choices.forEach((choice, choiceIndex) => {
        const input = form.querySelector(`input[name="question-${questionIndex}"][value="${choiceIndex}"]`);
        const label = input?.closest("label");
        const status = label?.querySelector(".topic-choice-status");

        label?.classList.remove("is-correct", "is-wrong");
        if (status) {
          status.textContent = "";
        }

        if (choice.correct) {
          label?.classList.add("is-correct");
          if (status) {
            status.textContent = "✓";
          }
        }

        if (!choice.correct && choiceIndex === selectedIndex) {
          label?.classList.add("is-wrong");
          if (status) {
            status.textContent = "×";
          }
        }
      });

      const feedback = form.querySelector(`[data-quiz-feedback="${questionIndex}"]`);
      const selectedChoice = question.choices[selectedIndex];
      const isCorrect = Boolean(selectedChoice?.correct);
      if (feedback && selectedChoice) {
        feedback.textContent = lesson.activities?.[activityType]?.isModuleExam
          ? `Correct answer: ${getCorrectChoice(question)?.text}${/[.!?]$/.test(getCorrectChoice(question)?.text || "") ? "" : "."} Why: ${question.explanation}`
          : getChoiceFeedback(question, selectedChoice);
        feedback.classList.toggle("is-correct", isCorrect);
        feedback.classList.toggle("is-wrong", !isCorrect);
      }
    });
  }

  function bindQuizForm(questions) {
    shell.querySelector("[data-quiz-form]")?.addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      if (form.dataset.checking === 'true') return;
      const translationQuestions = questions.filter(q => q.type === 'translation');
      const answered = (q, i) => q.type === 'translation' ? Boolean(form.querySelector(`[name="question-${i}"]`)?.value.trim()) : Boolean(form.querySelector(`input[name="question-${i}"]:checked`));
      if ((lesson.activities?.[activityType]?.requireAllAnswers || translationQuestions.length) && questions.some((q, index) => !answered(q, index))) {
        const result = shell.querySelector("[data-activity-result]");
        if (result) result.textContent = activityType === "lesson-quiz"
          ? "Answer every question before submitting the final quiz."
          : "Answer every question before submitting the required exercises.";
        const missingIndex = questions.findIndex((q, index) => !answered(q, index));
        form.querySelector(`[name="question-${missingIndex}"]`)?.focus();
        return;
      }
      let translationResults = [];
      let translationCheckId;
      let translationCheckIds;
      const controls = [...form.querySelectorAll('input, textarea, button')];
      const disabledBefore = controls.map(c => c.disabled);
      form.dataset.checking = 'true';
      if (translationQuestions.length) controls.forEach(c => c.disabled = true);
      try {
      if (translationQuestions.length) {
        const result = shell.querySelector('[data-activity-result]');
        if (result) result.textContent = 'Checking translations before calculating your score…';
        try {
          const data = await window.xenophonTranslationExercises.check(activityType, lesson.activities[activityType].translationRevision,
            questions.flatMap((q, i) => q.type === 'translation' ? [{ questionId: q.id, text: form.querySelector(`[name="question-${i}"]`).value }] : []));
          translationResults = data.results; translationCheckId = data.checkId; translationCheckIds = data.checkIds;
        } catch (error) { if (result) result.textContent = error.message; return; }
      }
      let correct = 0;

      const categoryStats = new Map();

      questions.forEach((question, questionIndex) => {
        const answer = form.querySelector(`input[name="question-${questionIndex}"]:checked`);
        const isCorrect = question.type === 'translation' ? Boolean(translationResults.find(r => r.questionId === question.id)?.passed) : Boolean(answer && question.choices[Number(answer.value)]?.correct);
        const category = question.category || "Uncategorized";

        if (isCorrect) {
          correct += 1;
        }

        if (question.category) {
          const stats = categoryStats.get(category) || {
            category,
            correct: 0,
            total: 0
          };
          stats.correct += isCorrect ? 1 : 0;
          stats.total += 1;
          categoryStats.set(category, stats);
        }
      });

      const score = Math.round((correct / questions.length) * 100);
      const threshold = lesson.activities?.[activityType]?.threshold || 0;
      const passed = threshold ? score >= threshold : true;
      const result = shell.querySelector("[data-activity-result]");
      const activity = lesson.activities?.[activityType] || {};
      const pointsPossible = activity.pointsPossible || activity.maxScore || questions.length;
      const pointsEarned = Math.round((correct / questions.length) * pointsPossible);
      const categoryScores = Array.from(categoryStats.values()).map((stats) => ({
        ...stats,
        percent: Math.round((stats.correct / stats.total) * 100)
      }));

      const answers = (activity.requiredMainExercises || translationQuestions.length || activity.isModuleExam || (lesson.id === "lesson-12" && activityType === "lesson-quiz")) ? questions.map((question, questionIndex) => {
        if (question.type === 'translation') return { questionId: question.id, text: form.querySelector(`[name="question-${questionIndex}"]`).value.trim().normalize('NFC') };
        const selected = form.querySelector(`input[name="question-${questionIndex}"]:checked`);
        return { questionId: question.id, choiceText: question.choices[Number(selected.value)].text };
      }) : undefined;
      const completedRound = questions.length && questions.every(answered);
      if (activityType === "module-review-practice" && completedRound) {
        window.xenophonAwards?.record({kind:"refresher",total:questions.length});
      }
      const savedResult = activityType === "module-review-practice" ? { score, passed } : await window.xenophonLessonProgress?.recordActivityResult({
        lessonSlug: lesson.id,
        activityType,
        practiceRound: ["lesson-quiz","module-exam"].includes(activityType) ? undefined :
          completedRound ? practiceRound : "incomplete",
        activityRevision: activity.revision,
        score,
        passed,
        pointsEarned,
        pointsPossible,
        categoryScores,
        answers,
        translationCheckId, translationCheckIds
      });
      if ((activity.requiredMainExercises || translationQuestions.length || (["lesson-quiz", "module-exam"].includes(activityType) && activity.revision)) && !savedResult) {
        if (result) result.textContent = "Your result could not be saved. Your answers are still here; submit again when connected.";
        return;
      }
      revealQuizFeedback(form, questions, translationResults);

      const serverScored = activity.requiredMainExercises || activity.isModuleExam || (lesson.id === "lesson-12" && activityType === "lesson-quiz") || (translationQuestions.length && Boolean(savedResult));
      const scoredPercent = serverScored ? Number(savedResult.score) : score;
      const scoredPassed = serverScored ? Boolean(savedResult.passed) : passed;
      const scoredPoints = serverScored ? Number(savedResult.pointsEarned) : pointsEarned;
      const scoredPossible = serverScored ? Number(savedResult.pointsPossible) : pointsPossible;
      if (scoredPassed && activityType === "lesson-quiz") {
        const savedCompletion = await window.xenophonLessonProgress?.completeLesson({
          lessonSlug: lesson.id,
          nextLessonSlug: lesson.nextLesson.id,
          advanceToNext: false,
          requireServer: Boolean(activity.revision)
        });
        if (activity.revision && !savedCompletion) {
          if (result) result.textContent = "Your quiz passed, but lesson completion could not be saved. Please try again when connected.";
          return;
        }
      }

      if (result) {
        const categoryFeedback = renderCategoryFeedback(activity, categoryScores);
        const retakeLink = activity.isModuleExam ? ` <a class="secondary-button" href="${escapeHtml(window.location.pathname + window.location.search)}">Retake Exam</a>` : "";
        const nextHref = activity.isModuleExam ? "module-2-andreia.html" : lesson.id === "lesson-12" && activityType === "lesson-quiz" ? "module-1-review.html" : escapeHtml(returnTo);
        const nextLabel = activity.isModuleExam ? "Continue to Module 2" : lesson.id === "lesson-12" && activityType === "lesson-quiz" ? "Continue to Module 1 Review" : "Return to Lesson";
        result.innerHTML = activityType === "module-review-practice"
          ? `Practice score: ${scoredPercent}% (${scoredPoints}/${scoredPossible}). Review every answer below. <a class="secondary-button" href="${escapeHtml(window.location.pathname + window.location.search)}">Try Exercises Again</a>`
          : scoredPassed
          ? `Passed with ${scoredPercent}% (${scoredPoints}/${scoredPossible} points). Review every answer below. <a class="primary-button" href="${nextHref}">${nextLabel}</a>${retakeLink}${categoryFeedback}`
          : `Score: ${scoredPercent}% (${scoredPoints}/${scoredPossible} points). Review every answer below.${activity.isModuleExam ? ` You need 28/40 (70%) to enter Module 2.${retakeLink}` : ` Try again to reach ${threshold || 80}%.`}${categoryFeedback}`;
      }
      if (activity.isModuleExam || activityType === "module-review-practice") {
        form.querySelectorAll('input[type="radio"], button[type="submit"]').forEach(control => { control.disabled = true; });
      }
      } finally {
        delete form.dataset.checking;
        if (translationQuestions.length) controls.forEach((c,i) => c.disabled = disabledBefore[i]);
      }
    });
  }

  function renderCategoryFeedback(activity, categoryScores) {
    if (!activity?.categoryFeedback || !categoryScores.length) {
      return "";
    }

    const rows = categoryScores.map((stats) => {
      const message = stats.percent < 70
        ? activity.categoryFeedback[stats.category] || "Review this category before trying again."
        : "On track.";
      return `
        <li>
          <strong>${escapeHtml(stats.category)}</strong>
          <span>${stats.correct}/${stats.total} (${stats.percent}%)</span>
          <span>${escapeHtml(message)}</span>
        </li>
      `;
    }).join("");

    return `
      <div class="category-feedback" aria-label="Category performance">
        <h2>Category Feedback</h2>
        <ul>${rows}</ul>
      </div>
    `;
  }

  async function initializeActivity() {
    await window.xenophonSitePolicy?.ready;
    renderLoading();
    await loadPublishedLessonContent();
    if(!window.xenophonOpenLessonAccess && window.xenophonIsLessonUnlocked && !window.xenophonIsLessonUnlocked(lessonSlug)) {window.location.replace('lessons.html');return;}


    if (!lesson) {
      renderUnavailable();
      return;
    }

    if (activityType === 'topic-practice' && topic) {
      const destination = new URL(returnTo, window.location.href);
      if (destination.origin === window.location.origin && destination.pathname.endsWith('/lesson.html')) {
        if (!params.has('returnTo')) destination.searchParams.set('page', '2');
        destination.hash = `after-practice=${encodeURIComponent(topic)}`;
        returnTo = destination.href;
      }
    }

    if (activityType === "vocab-flashcards" || activityType === "grammar-flashcards") {
      normalizeFlashcards();
      renderFlashcardStudy(false);
      return;
    }

    if (activityType === "topic-practice" || lesson.activities?.[activityType]?.practiceMode === "rounds") {
      renderTopicPractice();
      return;
    }

    if (activityType === 'translation-practice' && lesson.activities?.[activityType]?.expandingList) {
      await window.xenophonTranslationPractice.render({shell,activity:lesson.activities[activityType],lessonSlug:lesson.id,returnTo,renderShell});
      return;
    }
    if (activityType === "grammar-exercises") {
      renderGrammarExercises();
      return;
    }

    renderQuiz();
  }

  initializeActivity().then(() => window.xenophonRestoreFeedbackLocation?.());
}());
