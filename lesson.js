(function () {
  const shell = document.querySelector("[data-lesson-template]");
  const params = new URLSearchParams(window.location.search);
  const requestedLesson = params.get("lesson") || "1";
  const lessonSlug = window.xenophonLessonData?.normalizeLessonParam?.(requestedLesson) || normalizeLessonParam(requestedLesson);
  const IMAGE_PLACEMENT_OPTIONS = [
    { value: "inline-left", label: "Inline left with text wrap" },
    { value: "inline-right", label: "Inline right with text wrap" },
    { value: "full-width", label: "Full-width above text" },
    { value: "centered-between", label: "Centered between paragraphs" },
    { value: "hidden", label: "Hide image" },
  ];
  const staticLesson = window.xenophonLessonData?.getLesson(requestedLesson);
  let lesson = staticLesson;
  let page = null;
  let originalLessonForCancel = null;
  let editStatus = "";
  let isEditMode = false;
  let editorVersions = null;
  let practiceReturnPadding = null;
  let dictionaryReturnRestored = false;

  if (!shell) {
    return;
  }

  setActiveLesson(lesson);

  function normalizeLessonParam(value) {
    const raw = String(value || "1").trim().toLowerCase();
    if (/^\d+$/.test(raw)) {
      return `lesson-${raw}`;
    }
    return raw;
  }

  function setActiveLesson(nextLesson) {
    lesson = window.xenophonVocabulary?.apply(nextLesson) || nextLesson || null;
    const maxPage = lesson?.pages?.length || 1;
    const requestedPage = Math.max(1, Math.min(maxPage, Number(params.get("page") || "1")));
    page = lesson?.pages?.find((item) => item.page === requestedPage) || lesson?.pages?.[0] || null;

    if (lesson?.title) {
      document.title = `${lesson.title} - Learn Greek with Xenophon`;
    }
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

    function normalizeSectionTitle(value) {
      const normalizedTitle = String(value || "")
        .replace(/^\s*\d+\.\s*/, "")
        .trim()
        .toLowerCase();

      if (normalizedTitle.includes("nouns") && normalizedTitle.includes("cases") && normalizedTitle.includes("agreement")) {
        return "nouns-cases-agreement";
      }

      if (normalizedTitle.includes("use of the definite article")) {
        return "definite-article";
      }

      return normalizedTitle;
    }

    function mergeById(fallbackItems = [], databaseItems = [], options = {}) {
      const getIdentity = options.getIdentity || ((item) => item?.id || item?.type);
      const mergeItem = options.mergeItem || ((existing) => existing);
      const merged = [];
      const existingIds = new Map();

      databaseItems.forEach((item) => {
        const itemId = getIdentity(item);
        if (itemId && existingIds.has(itemId)) {
          const existingIndex = existingIds.get(itemId);
          merged[existingIndex] = mergeItem(merged[existingIndex], item);
          return;
        }

        if (itemId) {
          existingIds.set(itemId, merged.length);
        }
        merged.push(item);
      });

      fallbackItems.forEach((item) => {
        const itemId = getIdentity(item);
        if (itemId && existingIds.has(itemId)) {
          const existingIndex = existingIds.get(itemId);
          merged[existingIndex] = mergeItem(merged[existingIndex], item);
        } else {
          if (itemId) {
            existingIds.set(itemId, merged.length);
          }
          merged.push(item);
        }
      });

      return merged;
    }

    function mergeGrammarContent(fallbackGrammar, databaseGrammar) {
      if (!databaseGrammar) {
        return fallbackGrammar;
      }

      if (databaseGrammar.authoritative) return databaseGrammar;

      if (!fallbackGrammar) {
        return databaseGrammar;
      }

      function mergeExamples(existingExamples = [], incomingExamples = []) {
        const merged = [...existingExamples];
        const seen = new Set(
          merged.map((example) => `${example?.title || ""}|${example?.greek || ""}|${example?.english || ""}`)
        );

        incomingExamples.forEach((example) => {
          const key = `${example?.title || ""}|${example?.greek || ""}|${example?.english || ""}`;
          if (!seen.has(key)) {
            seen.add(key);
            merged.push(example);
          }
        });

        return merged;
      }

      return {
        ...fallbackGrammar,
        ...databaseGrammar,
        sections: Array.isArray(databaseGrammar.sections)
          ? mergeById(fallbackGrammar.sections || [], databaseGrammar.sections, {
              getIdentity: (section) => normalizeSectionTitle(section?.title) || section?.id,
              mergeItem: (existing, incoming) => ({
                ...existing,
                ...incoming,
                body: incoming.body?.length ? incoming.body : existing.body,
                table: incoming.table || existing.table,
                tables: incoming.tables || existing.tables,
                formList: incoming.formList || existing.formList,
                examples: mergeExamples(incoming.examples || [], existing.examples || []),
                practiceTopic: incoming.practiceTopic || existing.practiceTopic
              })
            })
          : fallbackGrammar.sections
      };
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
            questions: Array.isArray(databaseActivity.questions)
              ? (databaseActivity.authoritative || databaseActivity.revision === "lesson-1-exercises-v2" ? databaseActivity.questions : mergeById(fallbackActivity.questions || [], databaseActivity.questions))
              : fallbackActivity.questions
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
      grammar: mergeGrammarContent(fallback.grammar, databaseContent.grammar),
      culture: databaseContent.culture || fallback.culture,
      enrichment: databaseContent.enrichment || fallback.enrichment,
      activities: Object.keys(mergedActivities).length ? mergedActivities : fallback.activities,
      pages: databaseContent.pages?.length ? databaseContent.pages : fallback.pages,
      vocabulary: databaseContent.vocabulary !== undefined ? databaseContent.vocabulary : fallback.vocabulary
    };
  }

  function readSession() {
    return window.xenophonAuth?.readSession?.() || null;
  }

  function isAdministrator() {
    const session = readSession();
    return session?.activeRole === "administrator" && Boolean(session.roles?.includes("administrator"));
  }

  function isStaffView() {
    const session = readSession();
    return ["professor", "administrator"].includes(session?.activeRole)
      && Boolean(session.roles?.includes(session.activeRole));
  }

  async function loadPublishedLessonContent() {
    try {
      const response = await fetch(`/api/lesson-content?slug=${encodeURIComponent(lessonSlug)}`);
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.error || "Lesson content override could not be loaded.");
      }

      if (data.content) {
        setActiveLesson(mergeLessonContent(staticLesson, data.content));
      }
    } catch (error) {
      console.warn("Using static lesson-data.js fallback for lesson content.", error);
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

  function resolveLessonImagePath(value) {
    const raw = String(value || "").trim();

    if (!raw) {
      return "";
    }

    if (raw.startsWith("/asset/")) {
      return `assets/${raw.slice("/asset/".length)}`;
    }

    if (raw.startsWith("/assets/")) {
      return `assets/${raw.slice("/assets/".length)}`;
    }

    if (/^(https?:|data:|blob:|\/)/i.test(raw) || raw.startsWith("assets/") || raw.startsWith("maps/assets/")) {
      return raw;
    }

    if (raw.startsWith("asset/")) {
      return `assets/${raw.slice("asset/".length)}`;
    }

    if (!raw.includes("/")) {
      return `assets/${raw}`;
    }

    return raw;
  }

  function normalizeImagePlacement(value) {
    const raw = String(value || "").trim();
    return IMAGE_PLACEMENT_OPTIONS.some((option) => option.value === raw) ? raw : "inline-left";
  }

  function renderLessonImageFigure(image, alt = "", placement = "inline-left", caption = "") {
    const resolvedImage = resolveLessonImagePath(image);
    const normalizedPlacement = normalizeImagePlacement(placement);

    if (!resolvedImage || normalizedPlacement === "hidden") {
      return "";
    }

    return `
      <figure class="lesson-content-image lesson-content-image--${escapeHtml(normalizedPlacement)}">
        <img src="${escapeHtml(resolvedImage)}" alt="${escapeHtml(alt)}">
        ${caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : ""}
      </figure>
    `;
  }

  function renderParagraphsWithImage(paragraphs = [], image = "", alt = "", placement = "inline-left", caption = "") {
    const normalizedPlacement = normalizeImagePlacement(placement);
    const imageMarkup = renderLessonImageFigure(image, alt, normalizedPlacement, caption);
    const body = Array.isArray(paragraphs) ? paragraphs : [];

    if (!imageMarkup || normalizedPlacement !== "centered-between") {
      return `${imageMarkup}${body.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}`;
    }

    const [firstParagraph, ...remainingParagraphs] = body;
    const firstMarkup = firstParagraph ? `<p>${escapeHtml(firstParagraph)}</p>` : "";
    const remainingMarkup = remainingParagraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("");

    return `${firstMarkup}${imageMarkup}${remainingMarkup}`;
  }

  function activityUrl(type, pageNumber, topic = "") {
    const query = new URLSearchParams({
      lesson: String(lesson.number),
      type,
      returnTo: `lesson.html?lesson=${lesson.number}&page=${pageNumber}`
    });

    if (topic) {
      query.set("topic", topic);
    }

    return `activity.html?${query.toString()}`;
  }

  function renderSampleNotice() {
    return lesson.sampleNotice
      ? `<p class="lesson-sample-note is-visible" data-demo-notice>${escapeHtml(lesson.sampleNotice)}</p>`
      : "";
  }

  function renderHero() {
    const banner = lesson.banner || {};
    const bannerText = banner.text || lesson.greekTitle || banner.caption;
    const imageMarkup = banner.placeholder
      ? `<div class="lesson-hero__placeholder" role="img" aria-label="${escapeHtml(banner.alt || banner.placeholder)}">
          <span>${escapeHtml(banner.placeholder)}</span>
        </div>`
      : `<img src="${escapeHtml(banner.image)}" alt="${escapeHtml(banner.alt)}">`;

    return `
      <header class="lesson-hero${["lesson-8", "lesson-12"].includes(lesson.id) ? ` lesson-hero--${lesson.id}` : ""}">
        ${imageMarkup}
        <div class="lesson-hero__overlay">
          <p class="lesson-hero__kicker">Lesson ${lesson.number}</p>
          <h1 class="lesson-hero__title">${escapeHtml(lesson.title)}</h1>
          <p class="lesson-hero__caption greek-text" lang="grc">${escapeHtml(bannerText)}</p>
        </div>
      </header>
    `;
  }

  function renderLessonOverview() {
    if (!lesson.scope && !lesson.theme && !lesson.module) {
      return "";
    }

    return `
      <section class="lesson-section lesson-overview" aria-labelledby="lesson-overview-heading">
        <div>
          <p class="eyebrow">${escapeHtml(lesson.module || `Lesson ${lesson.number}`)}</p>
          <h2 id="lesson-overview-heading">${escapeHtml(lesson.greekTitle || lesson.title)}</h2>
        </div>
        <dl class="lesson-meta-list">
          ${lesson.scope ? `
            <div>
              <dt>Scope</dt>
              <dd>${escapeHtml(lesson.scope)}</dd>
            </div>
          ` : ""}
          ${lesson.theme ? `
            <div>
              <dt>Theme</dt>
              <dd>${escapeHtml(lesson.theme)}</dd>
            </div>
          ` : ""}
        </dl>
      </section>
    `;
  }

  function dictionaryCitation(item, groupIndex, itemIndex) {
    const normalize = value => String(value || "").normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("el-GR");
    const head = value => normalize(value).split(",")[0].replace(/^(ὁ|ἡ|τό|τὸ|οἱ|αἱ|τά|τὰ)\s+/, "").trim();
    const citation = item.dictionaryForm || item.lemma || item.greek;
    const index = window.xenophonDictionaryEntryIndex || {};
    const candidate = [item.lemma, head(citation), head(item.greek)].map(normalize).find(value => Object.hasOwn(index, value));
    const returnURL = new URL(window.location.href);
    returnURL.searchParams.set("lesson", String(lesson.number));
    returnURL.searchParams.set("page", String(page.page));
    returnURL.hash = `dictionary-vocabulary-${groupIndex}-${itemIndex}`;
    const query = new URLSearchParams({returnTo: returnURL.pathname + returnURL.search + returnURL.hash});
    if (candidate) query.set("entry", index[candidate]);
    else query.set("search", item.lemma || head(citation));
    return `<a class="greek-text vocab-entry__dictionary-link" lang="grc" data-dictionary-vocabulary-link href="greek-english-vocabulary.html?${escapeHtml(query.toString())}" title="Open full dictionary entry">${escapeHtml(citation)}</a>`;
  }

  function bindDictionaryVocabularyLinks() {
    shell.querySelectorAll('[data-dictionary-vocabulary-link]').forEach(link => {
      const rememberPosition = () => {
        const returnTo = new URL(link.href).searchParams.get('returnTo');
        const row = link.closest('li');
        dictionaryReturnRestored = false;
        try {
          sessionStorage.setItem('xenophon-dictionary-return:' + returnTo, JSON.stringify({top: row.getBoundingClientRect().top, width: window.innerWidth}));
        } catch { /* The return anchor also works when storage is unavailable. */ }
        try { history.replaceState(history.state, '', returnTo); } catch { /* Native link navigation remains available. */ }
      };
      link.addEventListener('click', rememberPosition);
      link.addEventListener('auxclick', rememberPosition);
    });
  }

  function restoreDictionaryVocabularyPosition() {
    if (dictionaryReturnRestored || !/^#dictionary-vocabulary-\d+-\d+$/.test(location.hash)) return;
    const row = document.getElementById(location.hash.slice(1));
    if (!row) return;
    let saved;
    try { saved = JSON.parse(sessionStorage.getItem('xenophon-dictionary-return:' + location.pathname + location.search + location.hash)); } catch { /* Use the anchor below. */ }
    const restore = () => requestAnimationFrame(() => {
      if (!row.isConnected) return;
      dictionaryReturnRestored = true;
      if (saved && Number.isFinite(saved.top) && saved.width === window.innerWidth) {
        window.scrollTo({top: row.getBoundingClientRect().top + window.scrollY - saved.top, behavior: 'instant'});
      } else row.scrollIntoView({block: 'center', behavior: 'instant'});
      row.querySelector('[data-dictionary-vocabulary-link]')?.focus({preventScroll: true});
    });
    const bannerReady = [...shell.querySelectorAll('.lesson-hero img')].map(image => image.complete ? Promise.resolve() : new Promise(resolve => {
      image.addEventListener('load', resolve, {once: true});
      image.addEventListener('error', resolve, {once: true});
    }));
    Promise.all([document.fonts?.ready, ...bannerReady]).then(restore);
  }

  function renderVocabulary() {
    const vocabularyGroups = (lesson.vocabulary || []).filter((group) => group.items?.length);

    if (!vocabularyGroups.length) {
      return "";
    }

    return `
      <section class="lesson-section" aria-labelledby="lesson-vocabulary-heading">
        <div class="lesson-section__header">
          <h2 id="lesson-vocabulary-heading">Vocabulary</h2>
          <a class="lesson-flashcard-link secondary-button" href="${activityUrl("vocab-flashcards", 1)}">Vocabulary Flashcards</a>
        </div>
        <div class="vocab-document">
          ${vocabularyGroups.map((group, groupIndex) => `
            <section class="vocab-group">
              <h3>${escapeHtml(group.category)}</h3>
              <ul>
                ${group.items.map((item, itemIndex) => `
                  <li id="dictionary-vocabulary-${groupIndex}-${itemIndex}">
                    <span class="vocab-entry__term">
                      <strong class="greek-text" lang="grc">${escapeHtml(item.greek)}</strong>
                      ${item.audioUrl ? `<button class="vocab-audio-button" type="button" data-vocab-audio="${escapeHtml(item.audioUrl)}" aria-label="Hear ${escapeHtml(item.greek)}">Play audio</button>` : ""}
                      ${!item.audioUrl && item.audioPlaceholder ? `<button class="vocab-audio-button vocab-audio-button--placeholder" type="button" disabled aria-label="Audio pending for ${escapeHtml(item.greek)}">Audio pending</button>` : ""}
                    </span>
                    <span class="vocab-entry__dash" aria-hidden="true">—</span>
                    <span class="vocab-entry__gloss">${escapeHtml(item.english)}</span>
                    <span class="vocab-entry__dictionary">Dictionary: ${dictionaryCitation(item, groupIndex, itemIndex)}</span>
                  </li>
                `).join("")}
              </ul>
            </section>
          `).join("")}
        </div>
      </section>
    `;
  }

  function renderReading() {
    const translation = String(lesson.reading.translation || "").trim();
    const showTranslation = isStaffView() || (translation && page.showTranslation !== false);
    return `
      <section class="lesson-section" aria-labelledby="lesson-reading-heading">
        <h2 id="lesson-reading-heading">${escapeHtml(lesson.reading.title)}</h2>
        ${lesson.reading.audioPlaceholder ? `
          <p class="reading-audio-placeholder" aria-label="Reading audio status">${escapeHtml(lesson.reading.audioPlaceholder)}</p>
        ` : ""}
        ${lesson.reading.introduction?.length ? `
          <div class="lesson-introduction-copy">
            ${lesson.reading.introduction.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}
          </div>
        ` : ""}
        <div class="greek-reading">
          ${lesson.reading.paragraphs.map((paragraph) => `
            <div class="reading-paragraph">
              <p class="greek-text" lang="grc">${escapeHtml(paragraph.greek)}</p>
              ${paragraph.gloss?.length ? renderGlossList(paragraph.gloss, "Reading Glosses") : ""}
            </div>
          `).join("")}
        </div>
        ${window.xenophonReadingTranslation?.render(lesson) || ""}
        ${showTranslation ? `
          <details class="translation-toggle">
            <summary>Show English Translation</summary>
            ${translation
              ? translation.split(/\n\s*\n/).map((paragraph) => `<p lang="en">${escapeHtml(paragraph)}</p>`).join("")
              : "<p>An English translation has not been added for this reading yet.</p>"}
          </details>
        ` : ""}
      </section>
    `;
  }

  function renderGlossList(entries, label = "Glosses") {
    return `
      <dl class="reading-gloss" aria-label="${escapeHtml(label)}">
        ${entries.map((entry) => `
          <div>
            <dt class="greek-text" lang="grc">${escapeHtml(entry.greek)}</dt>
            <dd>${escapeHtml(entry.english)}</dd>
          </div>
        `).join("")}
      </dl>
    `;
  }

  function renderReadingPage() {
    const includeVocabulary = page.includeVocabulary !== false;
    return `
      ${renderHero()}
      ${renderSampleNotice()}
      ${lesson.reading?.showQuickActions ? `
        <div class="lesson-page-actions lesson-reading-actions" aria-label="Reading tools">
          <a class="secondary-button" href="#lesson-vocabulary-heading">Vocabulary</a>
          <a class="secondary-button" href="${activityUrl("vocab-flashcards", 1)}">Flashcards</a>
        </div>
      ` : ""}
      <div class="lesson-reading-panel">
        ${includeVocabulary ? renderVocabulary() : ""}
        ${renderReading()}
      </div>
      ${renderPageNav()}
    `;
  }

  function renderWordStudy() {
    return `
      <section class="lesson-section word-building-panel ${lesson.wordStudy.blocks.length === 1 ? "word-building-panel--compact" : ""}" aria-labelledby="word-study-heading">
        <div class="lesson-section__header">
          <h2 id="word-study-heading">${escapeHtml(lesson.wordStudy.label)}</h2>
        </div>
        ${lesson.wordStudy.blocks.map((block, index) => `
          <div class="lesson-markdown-block" data-lesson-topic="${escapeHtml(block.practiceTopic || block.id || `word-study-${index}`)}">
            <h3>${escapeHtml(block.title)}</h3>
            ${block.practiceTopic ? `<a class="secondary-button" href="${activityUrl("topic-practice", 2, block.practiceTopic)}">Practice Word Study</a>` : ""}
            ${block.body.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}
            ${block.display?.length ? `
              <dl class="word-builder-list">
                ${block.display.map((entry) => `
                  <div>
                    <dt class="greek-text" lang="grc">${escapeHtml(entry.greek)}</dt>
                    <dd>${escapeHtml(entry.english)}</dd>
                  </div>
                `).join("")}
              </dl>
            ` : ""}
            ${block.connections?.length ? `
              <div class="word-builder-connections">
                <h4>English connections</h4>
                <ul>
                  ${block.connections.map((connection) => `<li>${escapeHtml(connection)}</li>`).join("")}
                </ul>
              </div>
            ` : ""}
          </div>
        `).join("")}
      </section>
    `;
  }

  function renderVocabularyPractice() {
    const hasPractice = Boolean(lesson.activities?.["vocab-practice"]?.questions?.length);

    return `
      <section class="lesson-section gate-panel" aria-labelledby="vocabulary-practice-heading">
        <div class="lesson-section__header">
          <h2 id="vocabulary-practice-heading">Vocabulary Practice</h2>
          <div class="lesson-button-row">
            <a class="secondary-button" href="${activityUrl("vocab-flashcards", page.page)}">Vocabulary Flashcards</a>
            ${hasPractice ? `<a class="primary-button" href="${activityUrl("vocab-practice", page.page)}">Practice Vocabulary</a>` : ""}
          </div>
        </div>
        <p class="gate-description">Review the lesson vocabulary before you move into the cultural reading and grammar practice.</p>
      </section>
    `;
  }

  function renderGrammarTable(table) {
    if (!table?.rows?.length) {
      return "";
    }

    const greekColumns = Array.isArray(table.greekColumns)
      ? new Set(table.greekColumns)
      : null;

    return `
      <div class="grammar-table-wrap">
        ${table.title ? `<h4>${escapeHtml(table.title)}</h4>` : ""}
        <table class="grammar-table">
          <thead>
            <tr>
              ${table.headers.map((header) => `<th scope="col">${escapeHtml(header)}</th>`).join("")}
            </tr>
          </thead>
          <tbody>
            ${table.rows.map((row) => `
              <tr>
                ${row.map((cell, index) => {
                  const tag = index === 0 ? "th" : "td";
                  const isGreekCell = greekColumns ? greekColumns.has(index) : index > 0;
                  const greekAttrs = isGreekCell ? 'class="greek-text" lang="grc"' : "";
                  const scopeAttr = index === 0 ? 'scope="row"' : "";
                  return `<${tag} ${[scopeAttr, greekAttrs].filter(Boolean).join(" ")}>${escapeHtml(cell)}</${tag}>`;
                }).join("")}
              </tr>
            `).join("")}
          </tbody>
        </table>
        ${table.note ? `<p class="grammar-table-note">${escapeHtml(table.note)}</p>` : ""}
      </div>
    `;
  }

  function renderGrammarTables(section) {
    return section.table ? renderGrammarTable(section.table) : "";
  }

  function renderGrammarExtraTables(section) {
    return (Array.isArray(section.tables) ? section.tables : []).map(renderGrammarTable).join("");
  }

  function renderGrammarFormList(section) {
    if (!section.formList?.items?.length) {
      return "";
    }

    return `
      <div class="grammar-form-list">
        <h4>${escapeHtml(section.formList.title || "Forms to learn")}</h4>
        <ul>
          ${section.formList.items.map((item) => `
            <li>
              <strong class="greek-text" lang="grc">${escapeHtml(item.greek)}</strong>
              <span aria-hidden="true">—</span>
              <span>${escapeHtml(item.english)}</span>
            </li>
          `).join("")}
        </ul>
      </div>
    `;
  }

  function renderGrammarChecks(section) {
    if (!section.checks?.length) {
      return "";
    }

    return `
      <div class="grammar-checks">
        <h4>Check Your Understanding</h4>
        ${section.checks.map((check) => `
          <details class="grammar-check">
            <summary>${escapeHtml(check.prompt)}</summary>
            <p>${escapeHtml(check.answer)}</p>
          </details>
        `).join("")}
      </div>
    `;
  }

  function renderVocabularyPage() {
    return `
      ${renderSampleNotice()}
      <header class="lesson-page-heading">
        <p class="eyebrow">Lesson ${lesson.number}</p>
        <h1>${escapeHtml(page.title)}</h1>
      </header>
      ${renderVocabulary()}
      ${lesson.reading.paragraphs[0]?.gloss?.length ? `
        <section class="lesson-section" aria-labelledby="reading-gloss-heading">
          <h2 id="reading-gloss-heading">Passage Glosses</h2>
          <p class="gate-description">These words appear in the reading, but they are glossed here instead of treated as required vocabulary yet.</p>
          ${renderGlossList(lesson.reading.paragraphs[0].gloss, "Passage words not in required vocabulary")}
        </section>
      ` : ""}
      ${renderWordStudy()}
      ${renderVocabularyPractice()}
      ${renderPageNav()}
    `;
  }

  function renderCulturePage() {
    const culture = lesson.culture || {};
    const cultureBanner = culture.banner || {};
    const culturePlan = culture.plan || {};
    const planImage = resolveLessonImagePath(culturePlan.image);

    return `
      ${renderSampleNotice()}
      ${cultureBanner.image ? `<figure class="lesson-culture-banner${cultureBanner.display === "full" ? " lesson-culture-banner--full" : ""}">
        <img src="${escapeHtml(resolveLessonImagePath(cultureBanner.image))}" alt="${escapeHtml(cultureBanner.alt || "")}">
        ${cultureBanner.caption || cultureBanner.credit ? `<figcaption>${escapeHtml(cultureBanner.caption || "")}${cultureBanner.credit ? ` <span>${escapeHtml(cultureBanner.credit)}</span>` : ""}${/^https:\/\//.test(cultureBanner.sourceUrl || "") ? ` <a href="${escapeHtml(cultureBanner.sourceUrl)}" target="_blank" rel="noopener noreferrer">Image source</a>.` : ""}${/^https:\/\//.test(cultureBanner.licenseUrl || "") ? ` <a href="${escapeHtml(cultureBanner.licenseUrl)}" target="_blank" rel="noopener noreferrer">License</a>.` : ""}</figcaption>` : ""}
      </figure>` : ""}
      <header class="lesson-page-heading">
        <p class="eyebrow">Culture and History</p>
        <h1>${escapeHtml(culture.title || page.title)}</h1>
      </header>
      ${(Array.isArray(culture.body) ? culture.body.length > 0 : Boolean(culture.body)) || culturePlan.title || culture.image || culture.imageUrl ? `<section class="lesson-section enrichment-panel culture-panel">
        <div class="lesson-rich-text">
          ${renderParagraphsWithImage(culture.body, culture.image || culture.imageUrl, culture.imageAlt, culture.imagePlacement, culture.imageCaption)}
        </div>
        ${culture.interactiveMap?.src === "maps/ten-thousand.html" ? `<figure class="culture-interactive-map">
          <iframe src="maps/ten-thousand.html" title="${escapeHtml(culture.interactiveMap.title || "The March of the Ten Thousand animated route")}" loading="lazy" allow="fullscreen" allowfullscreen></iframe>
          <figcaption>${escapeHtml(culture.interactiveMap.caption || "Animated route; historical locations are approximate.")} <a href="maps/ten-thousand.html" target="_blank" rel="noopener">Open full map ↗</a></figcaption>
        </figure>` : ""}
        ${culturePlan.title ? `<figure class="culture-plan">
          <h2>${escapeHtml(culturePlan.title)}</h2>
          ${planImage ? `<img src="${escapeHtml(planImage)}" alt="${escapeHtml(culturePlan.alt || culturePlan.title)}">` : `<div class="culture-plan__placeholder" role="note">${escapeHtml(culturePlan.placeholder || "Plan image to be added.")}</div>`}
          ${culturePlan.caption ? `<figcaption>${escapeHtml(culturePlan.caption)}</figcaption>` : ""}
          ${culturePlan.credit ? `<p class="culture-plan__credit">${escapeHtml(culturePlan.credit)}${/^https:\/\//.test(culturePlan.sourceUrl || "") ? ` <a href="${escapeHtml(culturePlan.sourceUrl)}" target="_blank" rel="noopener noreferrer">Map source</a>.` : ""}${/^https:\/\//.test(culturePlan.licenseUrl || "") ? ` <a href="${escapeHtml(culturePlan.licenseUrl)}" target="_blank" rel="noopener noreferrer">License</a>.` : ""}</p>` : ""}
        </figure>` : ""}
      </section>` : ""}
      ${Array.isArray(culture.sections) ? culture.sections.map((section) => `<section class="lesson-section enrichment-panel culture-panel">
        <h2>${escapeHtml(section.title || "Culture and History")}</h2>
        <div class="lesson-rich-text">${renderParagraphsWithImage(section.body, section.image || section.imageUrl, section.imageAlt, section.imagePlacement, section.imageCaption)}</div>
        ${Array.isArray(section.links) && section.links.length ? `<ul class="culture-work-links">${section.links.filter(link => /^https:\/\//.test(link.url || "")).map(link => `<li><a href="${escapeHtml(link.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.title)}</a></li>`).join("")}</ul>` : ""}
      </section>`).join("") : ""}
      ${culture.sources?.length ? `<section class="lesson-section"><details class="culture-sources"><summary>Sources and Further Reading</summary><ul>${culture.sources.filter((source) => /^https:\/\//.test(source.url)).map((source) => `<li><a href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.title)}</a></li>`).join("")}</ul></details></section>` : ""}
      ${culture.excerpt?.greek ? `<section class="lesson-section culture-excerpt" aria-labelledby="culture-excerpt-heading">
        <h2 id="culture-excerpt-heading">${escapeHtml(culture.excerpt.title || "Xenophon’s Own Words")}</h2>
        <p>${/^https:\/\//.test(culture.excerpt.url || "") ? `<a href="${escapeHtml(culture.excerpt.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(culture.excerpt.citation)}</a>` : escapeHtml(culture.excerpt.citation || "")}</p>
        <h3>Greek</h3><blockquote lang="grc">${escapeHtml(culture.excerpt.greek)}</blockquote>
        <h3>English Translation</h3><p lang="en">${escapeHtml(culture.excerpt.translation || "")}</p>
        <p class="muted">${escapeHtml(culture.excerpt.note || "")}</p>
      </section>` : ""}
      ${culture.questions?.length ? `
        <section class="lesson-section culture-questions" aria-labelledby="culture-questions-heading">
          <h2 id="culture-questions-heading">Comprehension and Reflection</h2>
          <div class="culture-question-list">
            ${culture.questions.map((question, index) => `
              <article class="culture-question">
                <h3>${index + 1}. ${escapeHtml(question.prompt)}</h3>
                <p>${escapeHtml(question.answer)}</p>
              </article>
            `).join("")}
          </div>
        </section>
      ` : ""}
      ${culture.review?.items?.length ? `<section class="lesson-section"><h2>${escapeHtml(culture.review.title || "Lesson Review")}</h2><ul>${culture.review.items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul><div class="lesson-button-row"><a class="secondary-button" href="lesson.html?lesson=${lesson.number}&page=1">Review Reading</a><a class="secondary-button" href="lesson.html?lesson=${lesson.number}&page=2">Review Language Study</a></div></section>` : ""}
      ${renderFinalQuizSection()}
      ${renderPageNav()}
    `;
  }

  function renderGrammar() {
    return `
      <section class="lesson-section grammar-panel" aria-labelledby="lesson-grammar-heading">
        <div class="lesson-section__header">
          <h2 id="lesson-grammar-heading">Grammar</h2>
          <a class="lesson-flashcard-link secondary-button" href="${activityUrl("grammar-flashcards", 2)}">Grammar Flashcards</a>
        </div>
        <p>${escapeHtml(lesson.grammar.intro)}</p>
        ${lesson.grammar.sections.map((section) => `
          <section class="grammar-subsection" id="${escapeHtml(section.id)}" data-lesson-topic="${escapeHtml(section.practiceTopic || section.id)}">
            <div class="grammar-subsection__heading">
              <h3>${escapeHtml(section.title)}</h3>
            </div>
            ${section.body.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("")}
            ${renderGrammarTables(section)}
            ${renderGrammarFormList(section)}
            ${renderGrammarChecks(section)}
            ${section.examples?.length ? `
              <div class="grammar-examples">
                ${section.examples.map((example) => `
                  <article class="grammar-example">
                    ${example.title ? `<h4>${escapeHtml(example.title)}</h4>` : ""}
                    <p class="grammar-example__greek greek-text" lang="grc">${escapeHtml(example.greek)}</p>
                    <p class="grammar-example__english">${escapeHtml(example.english)}</p>
                  </article>
                `).join("")}
              </div>
            ` : ""}
            ${renderGrammarExtraTables(section)}
            ${section.practiceTopic ? `<div class="lesson-button-row grammar-subsection__practice"><a class="secondary-button" href="${activityUrl("topic-practice", 2, section.practiceTopic)}">Practice This Topic</a></div>` : ""}
          </section>
        `).join("")}
      </section>
    `;
  }

  function renderGrammarGate() {
    const activity = lesson.activities?.["grammar-exercises"];
    if (!activity) return "";
    return `
      <section class="lesson-section gate-panel" aria-labelledby="grammar-exercises-heading">
        <div class="lesson-section__header">
          <h2 id="grammar-exercises-heading">Grammar Exercises</h2>
          <a class="primary-button" href="${activityUrl("grammar-exercises", 2)}">Grammar Exercises</a>
        </div>
        ${activity?.instructions ? `<p>${escapeHtml(activity.instructions)}</p>` : ""}
        <p class="gate-message" data-gate-message="grammar-exercises">${hasOpenLessonAccess() && !activity?.required ? "Open access is enabled during build testing; you may continue without passing this activity." : ""}</p>
      </section>
      ${lesson.activities?.['translation-practice'] ? `<section class="lesson-section gate-panel" aria-labelledby="translation-practice-heading">
        <div class="lesson-section__header"><h2 id="translation-practice-heading">Translation Exercises</h2>
          <a class="primary-button" href="${activityUrl('translation-practice',2)}">Translation Exercises</a></div>
        <p class="gate-message" data-gate-message="translation-practice"></p>
      </section>` : ''}
    `;
  }

  function renderGrammarSummary() {
    const summary = lesson.grammar?.summary;

    if (!summary?.items?.length) {
      return "";
    }

    return `
      <section class="lesson-section grammar-summary-panel" aria-labelledby="lesson-grammar-summary-heading">
        <h2 id="lesson-grammar-summary-heading">${escapeHtml(summary.title || "Grammar Summary")}</h2>
        <ul>
          ${summary.items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}
        </ul>
      </section>
    `;
  }

  function renderGrammarPage() {
    return `
      ${renderSampleNotice()}
      <header class="lesson-page-heading">
        <p class="eyebrow">Lesson ${lesson.number}</p>
        <h1>${escapeHtml(page.title)}</h1>
      </header>
      ${renderWordStudy()}
      ${lesson.grammar?.objectives?.length ? `
        <section class="lesson-section" aria-labelledby="lesson-objectives-heading">
          <h2 id="lesson-objectives-heading">Learning Objectives</h2>
          <p>By the end of this page, you should be able to:</p>
          <ul>${lesson.grammar.objectives.map((objective) => `<li>${escapeHtml(objective)}</li>`).join("")}</ul>
        </section>
      ` : ""}
      ${renderGrammar()}
      ${renderGrammarSummary()}
      ${renderGrammarGate()}
      ${page.page === lesson.pages.length ? renderFinalQuizSection() : ""}
      ${renderPageNav()}
    `;
  }

  function renderQuizPage() {
    return `
      ${renderSampleNotice()}
      <header class="lesson-page-heading">
        <p class="eyebrow">Lesson ${lesson.number}</p>
        <h1>${escapeHtml(page.title)}</h1>
      </header>
      <section class="lesson-section gate-panel lesson-quiz-panel" aria-labelledby="lesson-quiz-heading">
        <div class="lesson-section__header">
          <div>
            <p class="eyebrow">Mastery Check</p>
            <h2 id="lesson-quiz-heading">${escapeHtml(lesson.activities["lesson-quiz"]?.title || "Final Lesson Quiz")}</h2>
          </div>
          <a class="primary-button" href="${activityUrl("lesson-quiz", page.page)}">Take Final Lesson Quiz</a>
        </div>
        <p class="gate-description">${hasOpenLessonAccess() ? "This quiz checks vocabulary, grammar, and reading comprehension. Open access is enabled during build testing, so you can continue without passing it." : "This quiz checks vocabulary, grammar, and reading comprehension. Passing it unlocks the next lesson."}</p>
        <p class="gate-message" data-gate-message="lesson-quiz"></p>
      </section>
      ${renderPageNav()}
    `;
  }

  function renderFinalQuizSection() {
    const quiz = lesson.activities?.["lesson-quiz"];
    if (!quiz) {
      return "";
    }

    return `
      <section class="lesson-section gate-panel lesson-quiz-panel" aria-labelledby="lesson-quiz-heading">
        <div class="lesson-section__header">
          <div>
            <h2 id="lesson-quiz-heading">${quiz.isModuleExam ? "Module 1 Exam" : "Final Quiz"}</h2>
            <p class="quiz-subheading">Mastery Check</p>
            <h3>${escapeHtml(quiz.title || "Lesson Quiz")}</h3>
          </div>
          <a class="primary-button" href="${activityUrl("lesson-quiz", page.page)}">${quiz.isModuleExam ? "Take Module 1 Exam" : "Take Final Lesson Quiz"}</a>
        </div>
        <p class="gate-description">${quiz.isModuleExam ? "The cumulative exam covers Lessons 1–12. Pass with at least 70% to enter Module 2. Retakes are allowed." : "This quiz checks vocabulary, grammar, and reading comprehension."}</p>
        ${quiz.instructions ? `<p>${escapeHtml(quiz.instructions)}</p>` : ""}
        ${hasOpenLessonAccess() && !quiz.required ? `<p class="gate-message" data-gate-message="lesson-quiz">Temporary build testing note: open access is enabled, but lesson completion still requires passing the quiz.</p>` : `<p class="gate-message" data-gate-message="lesson-quiz"></p>`}
      </section>
    `;
  }

  function hasOpenLessonAccess() {
    return Boolean(window.xenophonOpenLessonAccess);
  }

  function renderAdminToolbar() {
    if (!isAdministrator() || !lesson?.id) {
      return "";
    }

    return `
      <section class="lesson-admin-toolbar" aria-label="Lesson administrator tools">
        <div>
          <p class="eyebrow">Administrator</p>
          <h2>${escapeHtml(lesson.number ? `Lesson ${lesson.number}` : lesson.title)} Content Editor</h2>
          ${editStatus ? `<p class="lesson-admin-status">${escapeHtml(editStatus)}</p>` : ""}
        </div>
        <div class="lesson-button-row">
          ${isEditMode ? `
            <button class="secondary-button" type="button" data-lesson-editor-action="cancel">Cancel</button>
            <button class="secondary-button" type="button" data-lesson-editor-action="save-draft">Save Draft</button>
            <button class="primary-button" type="button" data-lesson-editor-action="save">Publish Changes</button>
          ` : `
            <button class="primary-button" type="button" data-lesson-editor-action="edit">Edit</button>
          `}
        </div>
      </section>
    `;
  }

  function renderInput(label, name, value = "") {
    return `
      <label class="lesson-editor-field">
        <span>${escapeHtml(label)}</span>
        <input type="text" value="${escapeHtml(value)}" data-editor-field="${escapeHtml(name)}">
      </label>
    `;
  }

  function renderTextarea(label, name, value = "", rows = 5) {
    return `
      <label class="lesson-editor-field">
        <span>${escapeHtml(label)}</span>
        <textarea rows="${rows}" data-editor-field="${escapeHtml(name)}">${escapeHtml(value)}</textarea>
      </label>
    `;
  }

  function renderSelect(label, name, value = "", options = []) {
    return `
      <label class="lesson-editor-field">
        <span>${escapeHtml(label)}</span>
        <select data-editor-field="${escapeHtml(name)}">
          ${options.map((option) => `
            <option value="${escapeHtml(option.value)}" ${option.value === value ? "selected" : ""}>${escapeHtml(option.label)}</option>
          `).join("")}
        </select>
      </label>
    `;
  }

  function renderRemoveButton(label = "Remove") {
    return `<button class="secondary-button lesson-editor-remove" type="button" data-lesson-editor-action="remove-row">${escapeHtml(label)}</button>`;
  }

  function joinParagraphs(value) {
    return Array.isArray(value) ? value.join("\n\n") : "";
  }

  function joinLines(value) {
    return Array.isArray(value) ? value.join("\n") : "";
  }

  function splitParagraphs(value) {
    return String(value || "")
      .split(/\n\s*\n/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  function splitLines(value) {
    return String(value || "")
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  function formatGreekEnglishBlock(items = []) {
    return items
      .filter((item) => item?.greek || item?.english)
      .map((item) => `${item.greek || ""} — ${item.english || ""}`.trim())
      .join("\n");
  }

  function joinPrincipalParts(value) {
    if (Array.isArray(value)) {
      return value.filter(Boolean).join(", ");
    }

    return value || "";
  }

  function parseCategoryLine(line) {
    const match = String(line || "").match(/^cat(?:e(?:gory|tory)|gory)\s*:\s*(.+)$/i);
    return match ? match[1].trim() : "";
  }

  function parseGreekEnglishBlock(value, label = "Vocabulary") {
    return String(value || "")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .filter((line) => !parseCategoryLine(line))
      .map((line, index) => {
        const match = line.match(/^(.+?)\s+[—–-]\s+(.+)$/);

        if (!match) {
          throw new Error(`${label} line ${index + 1} must use the format Greek — definition.`);
        }

        return {
          greek: match[1].trim(),
          english: match[2].trim(),
        };
      });
  }

  function categoryFromGreekEnglishBlock(value) {
    return String(value || "")
      .split("\n")
      .map(parseCategoryLine)
      .find(Boolean) || "";
  }

  function fieldValue(name, root = shell) {
    return root.querySelector(`[data-editor-field="${name}"]`)?.value || "";
  }

  function hasEditorField(name, root = shell) {
    return Boolean(root.querySelector(`[data-editor-field="${name}"]`));
  }

  function renderLessonTitleEditor() {
    const greekTitle = lesson.greekTitle || lesson.banner?.text || lesson.banner?.caption || "";

    return `
      <section class="lesson-editor-card" aria-labelledby="lesson-editor-title">
        <h3 id="lesson-editor-title">Lesson Title</h3>
        ${renderInput("English title", "lesson-title", lesson.title || "")}
        ${renderTextarea("Greek title / banner text", "lesson-greek-title", greekTitle, 3)}
      </section>
    `;
  }

  function renderVocabularyEditor() {
    return `
      <section class="lesson-editor-card" aria-labelledby="lesson-editor-vocabulary">
        <div class="lesson-section__header">
          <h3 id="lesson-editor-vocabulary">Vocabulary</h3>
          <button class="secondary-button" type="button" data-lesson-editor-action="add-vocab-group">Add Group</button>
        </div>
        <div class="lesson-editor-list">
          ${(lesson.vocabulary || []).map((group) => `
            <section class="lesson-editor-group" data-editor-row="vocab-group">
              <div class="lesson-section__header">
                ${renderInput("Category", "vocab-category", group.category || "")}
                <div class="lesson-button-row">
                  <button class="secondary-button" type="button" data-lesson-editor-action="add-vocab-item">Add Word</button>
                  ${renderRemoveButton("Remove Group")}
                </div>
              </div>
              <div class="lesson-editor-table">
                ${(group.items || []).map((item) => renderVocabularyItemEditor(item)).join("")}
              </div>
            </section>
          `).join("")}
        </div>
      </section>
    `;
  }

  function renderVocabularyItemEditor(item = {}) {
    return `
      <section class="lesson-editor-group lesson-editor-subgroup" data-editor-row="vocab-item">
        <div class="lesson-section__header">
          <h4 class="greek-text" lang="grc">${escapeHtml(item.displayForm || item.display_form || item.greek || item.lemma || "New word")}</h4>
          ${renderRemoveButton("Remove Word")}
        </div>
        <div class="lesson-editor-row lesson-editor-row--three">
          ${renderInput("Lesson display", "vocab-display-form", item.displayForm || item.display_form || item.greek || "")}
          ${renderInput("Lemma", "vocab-lemma", item.lemma || item.displayForm || item.display_form || item.greek || "")}
          ${renderInput("Part of speech", "vocab-part-of-speech", item.partOfSpeech || item.part_of_speech || "")}
        </div>
        <div class="lesson-editor-row lesson-editor-row--two">
          ${renderInput("English gloss", "vocab-english", item.english || item.gloss || "")}
          ${renderInput("Dictionary form", "vocab-dictionary-form", item.dictionaryForm || item.dictionary_form || "")}
        </div>
        <div class="lesson-editor-row lesson-editor-row--three">
          ${renderInput("Article", "vocab-article", item.article || "")}
          ${renderInput("Genitive", "vocab-genitive-form", item.genitiveForm || item.genitive_form || "")}
          ${renderInput("Gender", "vocab-gender", item.gender || "")}
        </div>
        <div class="lesson-editor-row lesson-editor-row--three">
          ${renderInput("Feminine", "vocab-feminine-form", item.feminineForm || item.feminine_form || "")}
          ${renderInput("Neuter", "vocab-neuter-form", item.neuterForm || item.neuter_form || "")}
          ${renderInput("Audio URL", "vocab-audio-url", item.audioUrl || item.audio_url || "")}
        </div>
        ${renderInput("Principal parts", "vocab-principal-parts", joinPrincipalParts(item.principalParts || item.principal_parts))}
      </section>
    `;
  }

  function renderReadingEditor() {
    return `
      <section class="lesson-editor-card" aria-labelledby="lesson-editor-reading">
        <div class="lesson-section__header">
          <h3 id="lesson-editor-reading">Greek Text and Glosses</h3>
          <button class="secondary-button" type="button" data-lesson-editor-action="add-reading-paragraph">Add Paragraph</button>
        </div>
        ${renderInput("Reading title", "reading-title", lesson.reading?.title || "")}
        ${renderTextarea("Reading introduction (separate paragraphs with a blank line)", "reading-introduction", joinParagraphs(lesson.reading?.introduction), 7)}
        ${renderTextarea("Guided translation", "reading-translation", lesson.reading?.translation || "", 4)}
        <div class="lesson-editor-list">
          ${(lesson.reading?.paragraphs || []).map((paragraph, index) => `
            <section class="lesson-editor-group" data-editor-row="reading-paragraph">
              <div class="lesson-section__header">
                <h4>Paragraph ${index + 1}</h4>
                <div class="lesson-button-row">
                  <button class="secondary-button" type="button" data-lesson-editor-action="add-gloss-row">Add Gloss</button>
                  ${renderRemoveButton("Remove Paragraph")}
                </div>
              </div>
              ${renderTextarea("Greek paragraph", "reading-greek", paragraph.greek || "", 7)}
              <div class="lesson-editor-table">
                ${(paragraph.gloss || []).map((entry) => renderReadingGlossEditor(entry)).join("")}
              </div>
            </section>
          `).join("")}
        </div>
      </section>
    `;
  }

  function renderReadingGlossEditor(entry = {}) {
    return `
      <div class="lesson-editor-row lesson-editor-row--gloss" data-editor-row="reading-gloss">
        ${renderInput("Greek/display", "reading-gloss-greek", entry.displayForm || entry.display_form || entry.greek || "")}
        ${renderInput("Lemma", "reading-gloss-lemma", entry.lemma || "")}
        ${renderInput("English", "reading-gloss-english", entry.english || "")}
        ${renderInput("Part of speech", "reading-gloss-part-of-speech", entry.partOfSpeech || entry.part_of_speech || "")}
        ${renderRemoveButton("Remove")}
      </div>
    `;
  }

  function renderPageOneEditor() {
    return `
      <section class="lesson-section lesson-editor" aria-labelledby="lesson-editor-heading">
        <h2 id="lesson-editor-heading">Edit Page 1</h2>
        ${renderLessonTitleEditor()}
        <section class="lesson-editor-card">
          <h3>Banner Image</h3>
          ${renderInput("Banner image", "banner-image", lesson.banner?.image || "")}
        </section>
        ${renderVocabularyEditor()}
        ${renderReadingEditor()}
      </section>
    `;
  }

  function renderWordStudyEditor() {
    return `
      <section class="lesson-editor-card" aria-labelledby="lesson-editor-word-study">
        <div class="lesson-section__header">
          <h3 id="lesson-editor-word-study">Word Study</h3>
          <button class="secondary-button" type="button" data-lesson-editor-action="add-word-block">Add Block</button>
        </div>
        ${renderInput("Label", "word-label", lesson.wordStudy?.label || "")}
        <div class="lesson-editor-list">
          ${(lesson.wordStudy?.blocks || []).map((block) => `
            <section class="lesson-editor-group" data-editor-row="word-block">
              <div class="lesson-section__header">
                ${renderInput("Block title", "word-title", block.title || "")}
                ${renderRemoveButton("Remove Block")}
              </div>
              ${renderTextarea("Body paragraphs", "word-body", joinParagraphs(block.body), 5)}
              ${renderInput("Practice topic", "word-practice-topic", block.practiceTopic || "")}
              <div class="lesson-section__header">
                <h4>Display rows</h4>
                <button class="secondary-button" type="button" data-lesson-editor-action="add-word-display">Add Display Row</button>
              </div>
              <div class="lesson-editor-table">
                ${(block.display || []).map((entry) => `
                  <div class="lesson-editor-row lesson-editor-row--three" data-editor-row="word-display">
                    ${renderInput("Greek", "word-display-greek", entry.greek || "")}
                    ${renderInput("Gloss", "word-display-english", entry.english || "")}
                    ${renderRemoveButton("Remove")}
                  </div>
                `).join("")}
              </div>
              ${renderTextarea("English connections, one per line", "word-connections", joinLines(block.connections), 4)}
            </section>
          `).join("")}
        </div>
      </section>
    `;
  }

  function renderGrammarEditor() {
    return `
      <section class="lesson-editor-card" aria-labelledby="lesson-editor-grammar">
        <div class="lesson-section__header">
          <h3 id="lesson-editor-grammar">Grammar</h3>
          <button class="secondary-button" type="button" data-lesson-editor-action="add-grammar-section">Add Section</button>
        </div>
        ${renderTextarea("Grammar intro", "grammar-intro", lesson.grammar?.intro || "", 4)}
        ${renderTextarea("Learning objectives, one per line", "grammar-objectives", joinLines(lesson.grammar?.objectives), 7)}
        <div class="lesson-editor-list">
          ${(lesson.grammar?.sections || []).map((section) => `
            <section class="lesson-editor-group" data-editor-row="grammar-section">
              <div class="lesson-section__header">
                ${renderInput("Section title", "grammar-title", section.title || "")}
                ${renderRemoveButton("Remove Section")}
              </div>
              <div class="lesson-editor-row lesson-editor-row--two">
                ${renderInput("Stable id", "grammar-id", section.id || "")}
                ${renderInput("Practice topic", "grammar-practice-topic", section.practiceTopic || "")}
              </div>
              ${renderTextarea("Body paragraphs", "grammar-body", joinParagraphs(section.body), 6)}
              ${renderTextarea("Table JSON", "grammar-table", section.table ? JSON.stringify(section.table, null, 2) : "", 6)}
              ${renderTextarea("Form list JSON", "grammar-form-list", section.formList ? JSON.stringify(section.formList, null, 2) : "", 5)}
              <div class="lesson-section__header">
                <h4>Examples</h4>
                <button class="secondary-button" type="button" data-lesson-editor-action="add-grammar-example">Add Example</button>
              </div>
              <div class="lesson-editor-table">
                ${(section.examples || []).map((example) => `
                  <div class="lesson-editor-row lesson-editor-row--three" data-editor-row="grammar-example">
                    ${renderTextarea("Greek", "grammar-example-greek", example.greek || "", 3)}
                    ${renderTextarea("English", "grammar-example-english", example.english || "", 3)}
                    ${renderRemoveButton("Remove")}
                  </div>
                `).join("")}
              </div>
            </section>
          `).join("")}
        </div>
      </section>
    `;
  }

  function renderPageTwoEditor() {
    return `
      <section class="lesson-section lesson-editor" aria-labelledby="lesson-editor-heading">
        <h2 id="lesson-editor-heading">Edit Page 2</h2>
        ${renderLessonTitleEditor()}
        ${renderWordStudyEditor()}
        ${renderGrammarEditor()}
      </section>
    `;
  }

  function renderPageThreeEditor() {
    if (page?.template === "enrichment" && !lesson.culture) {
      return renderEnrichmentEditor();
    }

    return `
      <section class="lesson-section lesson-editor" aria-labelledby="lesson-editor-heading">
        <h2 id="lesson-editor-heading">Edit Page 3</h2>
        ${renderLessonTitleEditor()}
        <section class="lesson-editor-card" aria-labelledby="lesson-editor-culture">
          <div class="lesson-section__header">
            <h3 id="lesson-editor-culture">Greek World / Context</h3>
            <button class="secondary-button" type="button" data-lesson-editor-action="add-culture-question">Add Question</button>
          </div>
          ${renderInput("Culture title", "culture-title", lesson.culture?.title || "")}
          <h4>Page banner</h4>
          <div class="lesson-editor-row lesson-editor-row--two">
            ${renderInput("Banner image path or URL", "culture-banner-image", lesson.culture?.banner?.image || "")}
            ${renderInput("Banner alt text", "culture-banner-alt", lesson.culture?.banner?.alt || "")}
          </div>
          ${renderInput("Banner caption", "culture-banner-caption", lesson.culture?.banner?.caption || "")}
          ${renderInput("Image caption", "culture-image-caption", lesson.culture?.imageCaption || "")}
          <div class="lesson-editor-row lesson-editor-row--two">
            ${renderInput("Image path or URL", "culture-image", lesson.culture?.image || lesson.culture?.imageUrl || "")}
            ${renderInput("Image alt text", "culture-image-alt", lesson.culture?.imageAlt || "")}
          </div>
          ${renderSelect("Image placement", "culture-image-placement", normalizeImagePlacement(lesson.culture?.imagePlacement), IMAGE_PLACEMENT_OPTIONS)}
          ${renderTextarea("Body paragraphs", "culture-body", joinParagraphs(lesson.culture?.body), 8)}
          <div class="lesson-section__header">
            <h4>Additional Culture and History Sections</h4>
            <button class="secondary-button" type="button" data-lesson-editor-action="add-culture-section">Add Section</button>
          </div>
          <div class="lesson-editor-table">
            ${(lesson.culture?.sections || []).map((section) => `
              <div class="lesson-editor-group" data-editor-row="culture-section">
                <div class="lesson-section__header">
                  ${renderInput("Section title", "culture-section-title", section.title || "")}
                  ${renderRemoveButton("Remove Section")}
                </div>
                ${renderTextarea("Section paragraphs", "culture-section-body", joinParagraphs(section.body), 6)}
                ${renderInput("Section image", "culture-section-image", section.image || "")}
                ${renderInput("Image alt text", "culture-section-image-alt", section.imageAlt || "")}
                ${renderInput("Image caption", "culture-section-image-caption", section.imageCaption || "")}
                ${renderSelect("Image placement", "culture-section-image-placement", normalizeImagePlacement(section.imagePlacement), IMAGE_PLACEMENT_OPTIONS)}
                ${renderTextarea("Reading links (one title | https URL per line)", "culture-section-links", (section.links || []).map(link => `${link.title} | ${link.url}`).join("\n"), 3)}
              </div>
            `).join("")}
          </div>
          <h4>Plan</h4>
          ${renderInput("Plan title", "culture-plan-title", lesson.culture?.plan?.title || "")}
          <div class="lesson-editor-row lesson-editor-row--two">
            ${renderInput("Plan image path or URL", "culture-plan-image", lesson.culture?.plan?.image || "")}
            ${renderInput("Plan alt text", "culture-plan-alt", lesson.culture?.plan?.alt || "")}
          </div>
          ${renderInput("Plan placeholder", "culture-plan-placeholder", lesson.culture?.plan?.placeholder || "")}
          ${renderInput("Plan caption", "culture-plan-caption", lesson.culture?.plan?.caption || "")}
          ${renderInput("Plan credit", "culture-plan-credit", lesson.culture?.plan?.credit || "")}
          <div class="lesson-editor-row lesson-editor-row--two">
            ${renderInput("Plan source URL", "culture-plan-source", lesson.culture?.plan?.sourceUrl || "")}
            ${renderInput("Plan license URL", "culture-plan-license", lesson.culture?.plan?.licenseUrl || "")}
          </div>
          <h4>Comprehension and Reflection</h4>
          <div class="lesson-editor-table">
            ${(lesson.culture?.questions || []).map((question) => `
              <div class="lesson-editor-row lesson-editor-row--three" data-editor-row="culture-question">
                ${renderTextarea("Prompt", "culture-prompt", question.prompt || "", 3)}
                ${renderTextarea("Answer", "culture-answer", question.answer || "", 3)}
                ${renderRemoveButton("Remove")}
              </div>
            `).join("")}
          </div>
        </section>
      </section>
    `;
  }

  function renderEnrichmentEditor() {
    return `
      <section class="lesson-section lesson-editor" aria-labelledby="lesson-editor-heading">
        <h2 id="lesson-editor-heading">Edit Page 3</h2>
        ${renderLessonTitleEditor()}
        <section class="lesson-editor-card" aria-labelledby="lesson-editor-enrichment">
          <div class="lesson-section__header">
            <h3 id="lesson-editor-enrichment">Enrichment and Reflection</h3>
            <button class="secondary-button" type="button" data-lesson-editor-action="add-enrichment-section">Add Section</button>
          </div>
          <div class="lesson-editor-table">
            ${(lesson.enrichment || []).map((section) => `
              <div class="lesson-editor-group" data-editor-row="enrichment-section">
                <div class="lesson-section__header">
                  ${renderInput("Type", "enrichment-type", section.type || "")}
                  ${renderRemoveButton("Remove Section")}
                </div>
                ${renderInput("Title", "enrichment-title", section.title || "")}
                <div class="lesson-editor-row lesson-editor-row--two">
                  ${renderInput("Image path or URL", "enrichment-image", section.image || section.imageUrl || "")}
                  ${renderInput("Image alt text", "enrichment-image-alt", section.imageAlt || "")}
                </div>
                ${renderSelect("Image placement", "enrichment-image-placement", normalizeImagePlacement(section.imagePlacement), IMAGE_PLACEMENT_OPTIONS)}
                ${renderTextarea("Body paragraphs", "enrichment-body", joinParagraphs(section.body), 6)}
              </div>
            `).join("")}
          </div>
        </section>
      </section>
    `;
  }

  function renderEditor() {
    if (page?.template === "reading") {
      return renderPageOneEditor();
    }

    if (page?.template === "grammar") {
      return renderPageTwoEditor();
    }

    if (page?.template === "culture" || page?.template === "enrichment" || page?.page === 3) {
      return renderPageThreeEditor();
    }

    return `
      <section class="lesson-section lesson-editor">
        <h2>Editing is not enabled for this page yet.</h2>
      </section>
    `;
  }

  function parseJsonField(name, root, fallback) {
    const raw = fieldValue(name, root).trim();

    if (!raw) {
      return fallback;
    }

    try {
      return JSON.parse(raw);
    } catch (error) {
      throw new Error(`${name} must contain valid JSON.`);
    }
  }

  function readEditedLessonFromForm() {
    const draft = deepCopy(lesson);

    if (hasEditorField("lesson-title")) {
      draft.title = fieldValue("lesson-title");
    }

    if (hasEditorField("lesson-greek-title")) {
      const greekTitle = fieldValue("lesson-greek-title");
      draft.greekTitle = greekTitle;
      draft.banner ||= {};
      draft.banner.text = greekTitle;
      draft.banner.caption = greekTitle;
    }

    if (page?.template === "reading") {
      draft.banner ||= {};
      draft.banner.image = fieldValue("banner-image");
      draft.vocabulary = Array.from(shell.querySelectorAll('[data-editor-row="vocab-group"]')).map((group) => {
        const fieldCategory = fieldValue("vocab-category", group);

        return {
          category: fieldCategory,
          items: Array.from(group.querySelectorAll('[data-editor-row="vocab-item"]')).map((item) => {
            const displayForm = fieldValue("vocab-display-form", item);
            const lemma = fieldValue("vocab-lemma", item);
            const principalParts = splitLines(fieldValue("vocab-principal-parts", item).replaceAll(",", "\n"));

            return {
              greek: displayForm,
              displayForm,
              lemma,
              english: fieldValue("vocab-english", item),
              partOfSpeech: fieldValue("vocab-part-of-speech", item),
              dictionaryForm: fieldValue("vocab-dictionary-form", item),
              article: fieldValue("vocab-article", item),
              genitiveForm: fieldValue("vocab-genitive-form", item),
              gender: fieldValue("vocab-gender", item),
              feminineForm: fieldValue("vocab-feminine-form", item),
              neuterForm: fieldValue("vocab-neuter-form", item),
              principalParts,
              audioUrl: fieldValue("vocab-audio-url", item),
            };
          }).filter((item) => item.greek || item.english),
        };
      });
      draft.reading ||= {};
      draft.reading.title = fieldValue("reading-title");
      draft.reading.introduction = splitParagraphs(fieldValue("reading-introduction"));
      draft.reading.translation = fieldValue("reading-translation");
      draft.reading.paragraphs = Array.from(shell.querySelectorAll('[data-editor-row="reading-paragraph"]')).map((paragraph) => ({
        greek: fieldValue("reading-greek", paragraph),
        gloss: Array.from(paragraph.querySelectorAll('[data-editor-row="reading-gloss"]')).map((entry) => ({
          greek: fieldValue("reading-gloss-greek", entry),
          displayForm: fieldValue("reading-gloss-greek", entry),
          lemma: fieldValue("reading-gloss-lemma", entry),
          english: fieldValue("reading-gloss-english", entry),
          partOfSpeech: fieldValue("reading-gloss-part-of-speech", entry),
        })).filter((entry) => entry.greek || entry.english),
      }));
    }

    if (page?.template === "grammar") {
      draft.wordStudy ||= {};
      draft.wordStudy.label = fieldValue("word-label");
      draft.wordStudy.blocks = Array.from(shell.querySelectorAll('[data-editor-row="word-block"]')).map((block) => ({
        title: fieldValue("word-title", block),
        practiceTopic: fieldValue("word-practice-topic", block),
        body: splitParagraphs(fieldValue("word-body", block)),
        display: Array.from(block.querySelectorAll('[data-editor-row="word-display"]')).map((entry) => ({
          greek: fieldValue("word-display-greek", entry),
          english: fieldValue("word-display-english", entry),
        })),
        connections: splitLines(fieldValue("word-connections", block)),
      }));

      draft.grammar ||= {};
      draft.grammar.authoritative = true;
      draft.grammar.intro = fieldValue("grammar-intro");
      draft.grammar.objectives = splitLines(fieldValue("grammar-objectives"));
      draft.grammar.sections = Array.from(shell.querySelectorAll('[data-editor-row="grammar-section"]')).map((section) => {
        const table = parseJsonField("grammar-table", section, undefined);
        const formList = parseJsonField("grammar-form-list", section, undefined);
        const nextSection = {
          ...deepCopy((lesson.grammar?.sections || []).find((item) => item.id === fieldValue("grammar-id", section)) || {}),
          id: fieldValue("grammar-id", section),
          title: fieldValue("grammar-title", section),
          body: splitParagraphs(fieldValue("grammar-body", section)),
          examples: Array.from(section.querySelectorAll('[data-editor-row="grammar-example"]')).map((example) => ({
            greek: fieldValue("grammar-example-greek", example),
            english: fieldValue("grammar-example-english", example),
          })),
          practiceTopic: fieldValue("grammar-practice-topic", section),
        };

        delete nextSection.table;
        delete nextSection.formList;

        if (table) {
          nextSection.table = table;
        }

        if (formList) {
          nextSection.formList = formList;
        }

        return nextSection;
      });
    }

    if (page?.template === "culture" || (page?.page === 3 && lesson.culture)) {
      draft.culture ||= {};
      draft.culture.title = fieldValue("culture-title");
      draft.culture.banner = {
        ...(draft.culture.banner || {}),
        image: fieldValue("culture-banner-image"),
        alt: fieldValue("culture-banner-alt"),
        caption: fieldValue("culture-banner-caption"),
      };
      draft.culture.image = fieldValue("culture-image");
      draft.culture.imageAlt = fieldValue("culture-image-alt");
      draft.culture.imageCaption = fieldValue("culture-image-caption");
      draft.culture.imagePlacement = fieldValue("culture-image-placement") || "inline-left";
      draft.culture.body = splitParagraphs(fieldValue("culture-body"));
      draft.culture.sections = Array.from(shell.querySelectorAll('[data-editor-row="culture-section"]')).map((section) => ({
        title: fieldValue("culture-section-title", section),
        image: fieldValue("culture-section-image", section),
        imageAlt: fieldValue("culture-section-image-alt", section),
        imageCaption: fieldValue("culture-section-image-caption", section),
        imagePlacement: fieldValue("culture-section-image-placement", section) || "full-width",
        body: splitParagraphs(fieldValue("culture-section-body", section)),
        links: fieldValue("culture-section-links", section).split("\n").map(line => { const divider = line.indexOf("|"); return { title: line.slice(0, divider).trim(), url: line.slice(divider + 1).trim() }; }).filter(link => link.title && /^https:\/\//.test(link.url)),
      }));
      draft.culture.plan = {
        title: fieldValue("culture-plan-title"),
        image: fieldValue("culture-plan-image"),
        alt: fieldValue("culture-plan-alt"),
        placeholder: fieldValue("culture-plan-placeholder"),
        caption: fieldValue("culture-plan-caption"),
        credit: fieldValue("culture-plan-credit"),
        sourceUrl: fieldValue("culture-plan-source"),
        licenseUrl: fieldValue("culture-plan-license"),
      };
      draft.culture.questions = Array.from(shell.querySelectorAll('[data-editor-row="culture-question"]')).map((question) => ({
        prompt: fieldValue("culture-prompt", question),
        answer: fieldValue("culture-answer", question),
      }));
    }

    if (page?.template === "enrichment" && !lesson.culture) {
      draft.enrichment = Array.from(shell.querySelectorAll('[data-editor-row="enrichment-section"]')).map((section) => ({
        type: fieldValue("enrichment-type", section),
        title: fieldValue("enrichment-title", section),
        image: fieldValue("enrichment-image", section),
        imageAlt: fieldValue("enrichment-image-alt", section),
        imagePlacement: fieldValue("enrichment-image-placement", section) || "inline-left",
        body: splitParagraphs(fieldValue("enrichment-body", section)),
      }));
    }

    return draft;
  }

  function getRowIndex(row, selector) {
    return Array.from(shell.querySelectorAll(selector)).indexOf(row);
  }

  function mutateEditorDraft(action, button) {
    const draft = readEditedLessonFromForm();

    if (action === "add-vocab-group") {
      draft.vocabulary ||= [];
      draft.vocabulary.push({ category: "New Group", items: [] });
    }

    if (action === "add-vocab-item") {
      const group = button.closest('[data-editor-row="vocab-group"]');
      const index = getRowIndex(group, '[data-editor-row="vocab-group"]');
      draft.vocabulary ||= [];
      draft.vocabulary[index] ||= { category: "New Group", items: [] };
      draft.vocabulary[index].items ||= [];
      draft.vocabulary[index].items.push({
        greek: "",
        displayForm: "",
        lemma: "",
        english: "",
        partOfSpeech: draft.vocabulary[index].category || "",
      });
    }

    if (action === "add-reading-paragraph") {
      draft.reading ||= {};
      draft.reading.paragraphs ||= [];
      draft.reading.paragraphs.push({ greek: "", gloss: [] });
    }

    if (action === "add-gloss-row") {
      const paragraph = button.closest('[data-editor-row="reading-paragraph"]');
      const index = getRowIndex(paragraph, '[data-editor-row="reading-paragraph"]');
      draft.reading ||= {};
      draft.reading.paragraphs ||= [];
      draft.reading.paragraphs[index] ||= { greek: "", gloss: [] };
      draft.reading.paragraphs[index].gloss ||= [];
      draft.reading.paragraphs[index].gloss.push({
        greek: "",
        displayForm: "",
        lemma: "",
        english: "",
        partOfSpeech: "",
      });
    }

    if (action === "add-word-block") {
      draft.wordStudy ||= {};
      draft.wordStudy.blocks ||= [];
      draft.wordStudy.blocks.push({ title: "New Word Study Block", body: [""], display: [], connections: [] });
    }

    if (action === "add-word-display") {
      const block = button.closest('[data-editor-row="word-block"]');
      const index = getRowIndex(block, '[data-editor-row="word-block"]');
      draft.wordStudy.blocks[index].display ||= [];
      draft.wordStudy.blocks[index].display.push({ greek: "", english: "" });
    }

    if (action === "add-grammar-section") {
      draft.grammar ||= {};
      draft.grammar.sections ||= [];
      draft.grammar.sections.push({
        id: "new-section",
        title: "New Grammar Section",
        body: [""],
        examples: [],
        practiceTopic: "",
      });
    }

    if (action === "add-grammar-example") {
      const section = button.closest('[data-editor-row="grammar-section"]');
      const index = getRowIndex(section, '[data-editor-row="grammar-section"]');
      draft.grammar.sections[index].examples ||= [];
      draft.grammar.sections[index].examples.push({ greek: "", english: "" });
    }

    if (action === "add-culture-section") {
      draft.culture ||= {};
      draft.culture.sections ||= [];
      draft.culture.sections.push({ title: "New Culture and History Section", body: [""] });
    }

    if (action === "add-culture-question") {
      draft.culture ||= {};
      draft.culture.questions ||= [];
      draft.culture.questions.push({ prompt: "", answer: "" });
    }

    if (action === "add-enrichment-section") {
      draft.enrichment ||= [];
      draft.enrichment.push({ type: "Enrichment", title: "New Section", body: [""] });
    }

    setActiveLesson(draft);
    render();
  }

  async function saveEditedLesson(action = "publish") {
    let draft;

    try {
      draft = readEditedLessonFromForm();
    } catch (error) {
      editStatus = error.message || "The lesson content could not be read.";
      render();
      return;
    }

    const session = readSession();

    try {
      const response = await fetch(`/api/admin/lesson-content?slug=${encodeURIComponent(lesson.id)}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-xenophon-user-email": session?.email || "",
        },
        body: JSON.stringify({
          email: session?.email || "",
          activeRole: session?.activeRole || "",
          password: window.xenophonAuth.readVisiblePassword(session.email),
          action,
          content: draft,
          ...(editorVersions ? {expectedVersion:editorVersions.publishedVersion,expectedDraftVersion:editorVersions.draftVersion} : {}),
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const duplicateText = data.duplicates?.length
          ? ` Repeated vocabulary: ${data.duplicates.map((item) => `${item.greek} (${item.first_lesson})`).join(", ")}.`
          : "";
        throw new Error(data.details?.join(" ") || `${data.error || "Lesson content could not be saved."}${duplicateText}`);
      }

      setActiveLesson(data.content);
      editorVersions = action === 'draft' ? {publishedVersion:editorVersions?.publishedVersion || 0,draftVersion:data.version} : {publishedVersion:data.version,draftVersion:0};
      if(action === 'publish') { originalLessonForCancel = null; isEditMode = false; }
      editStatus = action === 'draft' ? 'Draft saved. Students still see the published lesson.' : `Published ${lesson.title || lesson.id}.`;
      render();
    } catch (error) {
      editStatus = error.message || "Lesson content could not be saved.";
      setActiveLesson(draft);
      render();
    }
  }

  function bindEditorControls() {
    shell.querySelectorAll("[data-lesson-editor-action]").forEach((button) => {
      button.addEventListener("click", async () => {
        const action = button.dataset.lessonEditorAction;

        if (action === "edit") {
          originalLessonForCancel = deepCopy(lesson);
          try { await loadEditorDraft(); } catch(error) { editStatus = error.message; render(); return; }
          isEditMode = true;
          editStatus = "";
          render();
          return;
        }

        if (action === "cancel") {
          setActiveLesson(originalLessonForCancel);
          originalLessonForCancel = null;
          isEditMode = false;
          editStatus = "Unsaved edits were discarded.";
          render();
          return;
        }

        if (action === "save" || action === "save-draft") {
          button.setAttribute("aria-busy", "true");
          await saveEditedLesson(action === 'save-draft' ? 'draft' : 'publish');
          return;
        }

        if (action === "remove-row") {
          button.closest("[data-editor-row]")?.remove();
          try {
            setActiveLesson(readEditedLessonFromForm());
            render();
          } catch (error) {
            editStatus = error.message || "That row could not be removed.";
            render();
          }
          return;
        }

        mutateEditorDraft(action, button);
      });
    });
  }

  function renderEnrichmentPage() {
    return `
      ${renderSampleNotice()}
      <header class="lesson-page-heading">
        <p class="eyebrow">Lesson ${lesson.number}</p>
        <h1>Lesson Reflection and Review</h1>
      </header>
      ${lesson.enrichment.slice(0, 2).map((section) => `
        <section class="lesson-section enrichment-panel">
          <p class="eyebrow">${escapeHtml(section.type)}</p>
          <h2>${escapeHtml(section.title)}</h2>
          <div class="lesson-rich-text">
            ${renderParagraphsWithImage(section.body, section.image || section.imageUrl, section.imageAlt, section.imagePlacement)}
          </div>
        </section>
      `).join("")}
      <section class="lesson-section gate-panel lesson-quiz-panel" aria-labelledby="lesson-quiz-heading">
        <div class="lesson-section__header">
          <h2 id="lesson-quiz-heading">Final Lesson Quiz</h2>
          <a class="primary-button" href="${activityUrl("lesson-quiz", 3)}">Take Final Lesson Quiz</a>
        </div>
        <p class="gate-description">${hasOpenLessonAccess() ? "Use this quiz to check the reading, vocabulary, grammar, and reflection. Open access is enabled during build testing, so you can continue without passing it." : "Show that you can connect the reading, vocabulary, grammar, and reflection before moving on."}</p>
        <p class="gate-message" data-gate-message="lesson-quiz">${hasOpenLessonAccess() ? "Open access is enabled during build testing." : ""}</p>
      </section>
      ${renderPageNav()}
    `;
  }

  function getGateState() {
    const translationPractice = lesson.activities?.['translation-practice'];
    if (page.template === 'grammar' && translationPractice?.required && !isStaffView()) {
      for (const kind of ['grammar-exercises','translation-practice']) {
        const activity = lesson.activities[kind];
        if (!window.xenophonLessonProgress?.isActivityPassed(lesson.id,kind,activity.threshold || 80,activity.revision,activity.legacyCompletionRevision)) {
          return {type:kind,threshold:activity.threshold || 80,revision:activity.revision,legacyRevision:activity.legacyCompletionRevision,
            message:kind==='translation-practice' ? 'Complete Translation Exercises with eight sentences in each direction before continuing.' : 'Complete Grammar Exercises before continuing.'};
        }
      }
    }
    const requiredGrammar = lesson.activities?.['grammar-exercises'];
    if (page.template === 'grammar' && requiredGrammar?.requiredTranslations && !isStaffView() &&
        !window.xenophonLessonProgress?.isActivityPassed(lesson.id, 'grammar-exercises', requiredGrammar.threshold || 80, requiredGrammar.revision)) {
      return {type:'grammar-exercises',threshold:requiredGrammar.threshold || 80,revision:requiredGrammar.revision,
        message:'Complete all Grammar Exercises, including eight sentences in each translation direction, before continuing.'};
    }
    if (page.page === lesson.pages.length && page.template === "grammar" && lesson.activities?.["lesson-quiz"]?.required && !isStaffView()) {
      const quiz = lesson.activities["lesson-quiz"];
      const threshold = quiz.threshold || 80;
      return { type: "lesson-quiz", threshold, revision: quiz.revision, message: `Pass the final lesson quiz with ${threshold}% or higher to complete this lesson and continue.` };
    }
    if (["culture", "quiz"].includes(page.template) && lesson.activities?.["lesson-quiz"]?.required && !isStaffView()) {
      const threshold = lesson.activities["lesson-quiz"].threshold || 80;
      return { type: "lesson-quiz", threshold, revision: lesson.activities["lesson-quiz"].revision, message: `Pass the final lesson quiz with ${threshold}% or higher to complete this lesson and continue.` };
    }
    if (page.template === "grammar" && lesson.activities?.["grammar-exercises"]?.required && !isStaffView()) {
      const threshold = lesson.activities["grammar-exercises"].threshold || 80;
      return { type: "grammar-exercises", threshold, revision: lesson.activities["grammar-exercises"].requiredTranslations ? lesson.activities["grammar-exercises"].revision : undefined, message: `Complete all Grammar Exercises with ${threshold}% or higher to continue.` };
    }
    if (hasOpenLessonAccess()) {
      return null;
    }

    if (page.template === "grammar" && lesson.activities?.["grammar-exercises"]) {
      return {
        type: "grammar-exercises",
        threshold: lesson.activities["grammar-exercises"].threshold,
        message: `Complete Grammar Exercises with ${lesson.activities["grammar-exercises"].threshold || 80}% or higher to continue.`
      };
    }

    if ((page.template === "quiz" || page.template === "enrichment" || page.template === "culture") && lesson.activities?.["lesson-quiz"]) {
      return {
        type: "lesson-quiz",
        threshold: lesson.activities["lesson-quiz"].threshold,
        message: `Pass the final lesson quiz with ${lesson.activities["lesson-quiz"].threshold || 80}% or higher to unlock the next lesson.`
      };
    }

    return null;
  }

  function renderPageNav() {
    const previousPage = page.page - 1;
    const nextPage = page.page + 1;
    const gate = getGateState();
    const previousLessonUrl = getPreviousLessonUrl();
    const nextLessonUrl = getNextLessonUrl();
    const previousLabel = previousPage >= 1 ? "Previous" : previousLessonUrl ? "Previous Lesson" : "All Lessons";
    const nextLabel = page.page === lesson.pages.length ? (lesson.nextLesson?.id === "module-1-review" ? "Module 1 Review" : lesson.nextLesson?.id ? "Next Lesson" : "All Lessons") : "Next";
    const previousHref = previousPage >= 1
      ? `lesson.html?lesson=${lesson.number}&page=${previousPage}`
      : previousLessonUrl || "lessons.html";
    const nextHref = nextPage <= lesson.pages.length
      ? `lesson.html?lesson=${lesson.number}&page=${nextPage}`
      : nextLessonUrl;

    return `
      <nav class="lesson-page-nav" aria-label="Lesson page navigation">
        <a class="secondary-button" href="${previousHref}" data-lesson-nav="previous">${previousLabel}</a>
        <div class="lesson-page-nav__status">Page ${page.page} of ${lesson.pages.length}</div>
        <a class="primary-button gated-next" href="${nextHref}" data-lesson-nav="next" ${gate ? `data-required-gate="${gate.type}" aria-disabled="true"` : ""}>${nextLabel}</a>
      </nav>
    `;
  }

  function getPreviousLessonUrl() {
    const previousId = lesson.previousLesson?.id || "";
    const previousLesson = previousId ? window.xenophonLessonData?.getLesson(previousId) : null;

    if (previousLesson?.number) {
      return `lesson.html?lesson=${previousLesson.number}&page=1`;
    }

    return lesson.previousLesson?.fallbackUrl || "";
  }

  function getNextLessonUrl() {
    const nextId = lesson.nextLesson?.id || "";
    const nextLesson = nextId ? window.xenophonLessonData?.getLesson(nextId) : null;

    if (nextLesson?.number) {
      return `lesson.html?lesson=${nextLesson.number}&page=1`;
    }

    return lesson.nextLesson?.fallbackUrl || "lessons.html";
  }

  function render() {
    if (!lesson || !page) {
      shell.innerHTML = `
        <section class="lesson-section">
          <p class="eyebrow">Lesson unavailable</p>
          <h2>That lesson template is not ready yet.</h2>
          <p class="muted">Return to the lessons list and choose an available lesson.</p>
          <a class="secondary-button" href="lessons.html">All Lessons</a>
        </section>
      `;
      return;
    }

    let content = "";

    if (isEditMode) {
      content = renderEditor();
    } else if (page.template === "reading") {
      content = renderReadingPage();
    } else if (page.template === "vocabulary") {
      content = renderVocabularyPage();
    } else if (page.template === "culture") {
      content = renderCulturePage();
    } else if (page.template === "grammar") {
      content = renderGrammarPage();
    } else if (page.template === "quiz") {
      content = renderQuizPage();
    } else {
      content = renderEnrichmentPage();
    }

    shell.innerHTML = `${renderAdminToolbar()}${content}`;

    if (!isEditMode) {
      updateGateControls();
      bindVocabularyAudio();
      bindDictionaryVocabularyLinks();
      bindLessonNavigation();
      window.xenophonReadingTranslation?.bind(shell, lesson);
    }

    bindEditorControls();
    window.applyGreekTextStyling?.(shell);
  }

  function bindVocabularyAudio() {
    shell.querySelectorAll("[data-vocab-audio]").forEach((button) => {
      button.addEventListener("click", () => {
        const audio = new Audio(button.dataset.vocabAudio);
        audio.play().catch((error) => {
          console.warn("Vocabulary audio could not be played.", error);
        });
      });
    });
  }

  function updateGateControls() {
    const gate = getGateState();
    if (!gate) {
      return;
    }

    const result = window.xenophonLessonProgress?.getActivityResult(lesson.id, gate.type);
    const passed = window.xenophonLessonProgress?.isActivityPassed(lesson.id, gate.type, gate.threshold, gate.revision, gate.legacyRevision);
    const nextLink = shell.querySelector(`[data-required-gate="${gate.type}"]`);
    const message = shell.querySelector(`[data-gate-message="${gate.type}"]`);

    if (nextLink) {
      nextLink.classList.toggle("is-disabled", !passed);
      nextLink.setAttribute("aria-disabled", passed ? "false" : "true");
    }

    if (message) {
      message.textContent = passed
        ? (result?.passed ? `Passed with ${Math.round(Number(result.score))}%. You may continue.` : "Passed on an earlier attempt. You may continue.")
        : gate.message;
    }
  }

  function bindLessonNavigation() {
    shell.querySelectorAll("[data-lesson-nav]").forEach((link) => {
      link.addEventListener("click", async (event) => {
        const requiredGate = link.dataset.requiredGate;
        if (requiredGate) {
          const gate = getGateState();
          const passed = window.xenophonLessonProgress?.isActivityPassed(lesson.id, requiredGate, gate?.threshold || 80, gate?.revision);
          if (!passed) {
            event.preventDefault();
            updateGateControls();
            return;
          }
        }

        if (link.dataset.lessonNav === "next") {
          event.preventDefault();
          link.setAttribute("aria-busy", "true");
          const nextPage = page.page + 1;

          if (nextPage <= lesson.pages.length) {
            const destination = lesson.pages.find((item) => item.page === nextPage);
            await window.xenophonLessonProgress?.markSegment({
              lessonSlug: lesson.id,
              segmentSlug: destination.slug,
              page: destination.page,
              title: destination.title
            });
            window.location.href = `lesson.html?lesson=${lesson.number}&page=${nextPage}`;
            return;
          }

          const quiz = lesson.activities?.["lesson-quiz"];
          const quizPassed = !quiz || window.xenophonLessonProgress?.isActivityPassed(lesson.id, "lesson-quiz", quiz.threshold, quiz.revision);
          if (!quizPassed && hasOpenLessonAccess()) {
            window.location.href = lesson.nextLesson.fallbackUrl;
            return;
          }
          const savedCompletion = await window.xenophonLessonProgress?.completeLesson({
            lessonSlug: lesson.id,
            nextLessonSlug: lesson.nextLesson.id,
            advanceToNext: true,
            requireServer: Boolean(quiz?.revision)
          });
          if (quiz?.revision && !savedCompletion) {
            link.removeAttribute("aria-busy");
            const message = shell.querySelector('[data-gate-message="lesson-quiz"]');
            if (message) message.textContent = "Progress could not be saved. Please try again when connected.";
            return;
          }
          window.location.href = lesson.nextLesson.fallbackUrl;
        }
      });
    });
  }

  function scrollAfterPractice() {
    if (window.location.hash.startsWith('#after-practice=')) {
      let practicedTopic;
      try { practicedTopic = decodeURIComponent(window.location.hash.slice('#after-practice='.length)); } catch { practicedTopic = ''; }
      const topics = [...shell.querySelectorAll('[data-lesson-topic]')];
      const currentIndex = topics.findIndex(section => section.dataset.lessonTopic === practicedTopic);
      const destination = currentIndex >= 0
        ? topics[currentIndex + 1] || shell.querySelector('#grammar-exercises-heading')?.closest('section')
        : null;
      if (destination) {
        const jumpToTopic = () => {
          // A short final section otherwise cannot reach the viewport top.
          // Add only the space needed for this return, restoring it on reruns.
          if (practiceReturnPadding === null) practiceReturnPadding = shell.style.paddingBottom;
          shell.style.paddingBottom = practiceReturnPadding;
          const destinationTop = destination.getBoundingClientRect().top + window.scrollY;
          const neededSpace = Math.ceil(window.innerHeight - (document.documentElement.scrollHeight - destinationTop));
          if (neededSpace > 0) {
            const existingPadding = parseFloat(window.getComputedStyle(shell).paddingBottom) || 0;
            shell.style.paddingBottom = `${existingPadding + neededSpace + 1}px`;
          }
          destination.scrollIntoView({ behavior: 'instant', block: 'start' });
          const heading = destination.querySelector('h2, h3');
          if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
        };
        if (document.fonts?.ready) document.fonts.ready.then(() => requestAnimationFrame(jumpToTopic));
        else requestAnimationFrame(jumpToTopic);
      }
    }
  }

  async function loadEditorDraft() {
    const session = readSession();
    const response = await fetch('/api/admin/course-content',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'read',slug:lesson.id,accountEmail:session.email,activeRole:session.activeRole,password:window.xenophonAuth.readVisiblePassword(session.email)})});
    const data=await response.json();if(!response.ok)throw new Error(data.error || 'The editor could not be loaded.');
    editorVersions={publishedVersion:data.publishedVersion,draftVersion:data.draftVersion};
    if(data.hasDraft){setActiveLesson(data.content);editStatus='Editing the saved draft. Students still see the published lesson.';}
  }

  async function init() {
    await window.xenophonSitePolicy?.ready;
    await loadPublishedLessonContent();
    if(params.get('edit') === '1' && isAdministrator()) {
      originalLessonForCancel=deepCopy(lesson);
      try { await loadEditorDraft(); isEditMode=true; } catch(error) { editStatus=error.message; }
    }
    if (page?.template === "reading") await window.xenophonReadingTranslation?.load(lesson);
    if (lesson?.number >= 13 && !isStaffView() && !window.xenophonModuleOneExamPassed?.()) {
      window.location.replace("module-1-review.html");
      return;
    }
    if (lesson?.number >= 6 && !isStaffView()) {
      const progress = readSession()?.progress || {};
      const passedCurrentQuiz = (progress.passedQuizRevisions?.["lesson-5"] || []).includes("lesson-5-final-quiz-v1");
      const alreadyBeyondLessonFive = Number(String(progress.currentLessonId || "").match(/^lesson-(\d+)$/)?.[1] || 0) >= 6
        || (progress.completedLessons || []).some((id) => Number(String(id).match(/^lesson-(\d+)$/)?.[1] || 0) >= 6);
      if (!passedCurrentQuiz && !alreadyBeyondLessonFive) {
        window.location.replace("lesson.html?lesson=5&page=2");
        return;
      }
    }
    if(!isStaffView() && !hasOpenLessonAccess() && window.xenophonIsLessonUnlocked && !window.xenophonIsLessonUnlocked(lesson.id)) {
      window.location.replace('lessons.html');return;
    }
    render();

    scrollAfterPractice();
    window.xenophonRestoreFeedbackLocation?.();
    restoreDictionaryVocabularyPosition();

    if (lesson && page) {
      window.xenophonLessonProgress?.markSegment({
        lessonSlug: lesson.id,
        segmentSlug: page.slug,
        page: page.page,
        title: page.title
      });
    }
  }

  window.addEventListener('hashchange', scrollAfterPractice);
  window.addEventListener('hashchange', restoreDictionaryVocabularyPosition);
  window.addEventListener('pageshow', restoreDictionaryVocabularyPosition);
  init();
}());
