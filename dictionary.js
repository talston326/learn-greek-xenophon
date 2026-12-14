(function () {
  const root = document.querySelector("[data-dictionary-root]");

  if (!root) {
    return;
  }

  const mode = root.dataset.dictionaryMode === "english-greek" ? "english-greek" : "greek-english";
  const searchInput = document.querySelector("[data-dictionary-search]");
  const statusEl = document.querySelector("[data-dictionary-status]");
  const tableBody = document.querySelector("[data-dictionary-rows]");
  const paginationEl = document.querySelector("[data-dictionary-pagination]");
  const pageSize = 50;
  let entries = [];
  let currentPage = 1;

  const tableWrap = root.querySelector('.dictionary-table-wrap');
  const detail = document.createElement('article');
  detail.className = 'dictionary-detail';
  detail.dataset.dictionaryDetail = '';
  detail.hidden = true;
  root.appendChild(detail);
  const detailCache = new Map();
  let detailController;
  let selectedKey = null;
  let resultsScroll = 0;
  let lastSelectedLink = null;

  function readLessonReturn() {
    const value = new URL(location.href).searchParams.get('returnTo');
    if (!value) return null;
    try {
      const url = new URL(value, location.href);
      const number = (url.searchParams.get('lesson') || '1').replace(/^lesson-/, '');
      if (url.origin !== location.origin || !/^\/lesson(?:\.html)?$/.test(url.pathname) || !/^\d+$/.test(number) || Number(number) < 1) return null;
      return {url: url.href, label: `← Return to Lesson ${Number(number)}`};
    } catch { return null; }
  }
  const lessonReturn = readLessonReturn();
  let lessonReturnBar = null;
  function lessonReturnLink() {
    const link = element('a', lessonReturn.label, 'secondary-button');
    link.href = lessonReturn.url;
    link.dataset.dictionaryReturnLesson = '';
    return link;
  }
  if (lessonReturn) {
    lessonReturnBar = element('nav', null, 'dictionary-detail-actions');
    lessonReturnBar.setAttribute('aria-label', 'Return to lesson');
    lessonReturnBar.appendChild(lessonReturnLink());
    root.prepend(lessonReturnBar);
  }

  function element(tag, text, className, lang) {
    const el = document.createElement(tag);
    if (text !== undefined && text !== null) el.textContent = text;
    if (className) el.className = className;
    if (lang) el.lang = lang;
    return el;
  }
  function stateURL(key) {
    const url = new URL(location.href);
    const query = searchInput?.value.trim() || '';
    if (query) url.searchParams.set('search', query); else url.searchParams.delete('search');
    if (currentPage > 1) url.searchParams.set('page', currentPage); else url.searchParams.delete('page');
    if (key) url.searchParams.set('entry', key); else url.searchParams.delete('entry');
    return url;
  }
  function entryLink(entry) {
    const link = element('a', entry.citation || entry.lemma, 'dictionary-entry-link', 'grc');
    link.href = stateURL(entry.key).href;
    link.dataset.entryKey = entry.key;
    link.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (!selectedKey) { resultsScroll = scrollY; lastSelectedLink = link; }
      openEntry(entry.key, true);
    });
    return link;
  }
  function safeLink(title, href) {
    const link = element('a', title);
    const url = new URL(href, location.href);
    if (!['https:', 'http:'].includes(url.protocol)) return element('span', title);
    link.href = url.href;
    if (url.origin !== location.origin) { link.target = '_blank'; link.rel = 'noopener noreferrer'; }
    return link;
  }
  function section(title) {
    const s = element('section'); s.appendChild(element('h3', title)); detail.appendChild(s); return s;
  }
  function paragraphs(parent, values) {
    for (const value of values || []) if (value) parent.appendChild(element('p', value));
  }
  function detailHeader() {
    detail.replaceChildren();
    const actions = element('div', null, 'dictionary-detail-actions');
    if (lessonReturn) actions.appendChild(lessonReturnLink());
    const back = element('button', '← Back to results', 'secondary-button');
    back.type = 'button'; back.dataset.dictionaryBack = '';
    back.addEventListener('click', () => showResults(true)); actions.appendChild(back); detail.appendChild(actions);
  }
  function showResults(push = false, restoreFocus = true) {
    detailController?.abort(); selectedKey = null;
    detail.hidden = true; tableWrap.hidden = false; paginationEl.hidden = false;
    if (lessonReturnBar) lessonReturnBar.hidden = false;
    if (push) history.pushState({}, '', stateURL(null));
    render();
    if (restoreFocus) {
      const resultLink = Array.from(tableBody.querySelectorAll('[data-entry-key]')).find(link => link.dataset.entryKey === lastSelectedLink?.dataset.entryKey);
      if (resultLink) resultLink.focus({preventScroll: true});
      else searchInput?.focus({preventScroll: true});
      window.scrollTo({top: resultsScroll, behavior: 'instant'});
    }
  }
  function renderDetail(entry) {
    detailHeader();
    const heading = element('h2', entry.lemma, 'dictionary-greek', 'grc');
    heading.tabIndex = -1; detail.appendChild(heading);
    detail.appendChild(element('p', entry.partOfSpeech, 'dictionary-word-class'));
    detail.appendChild(element('p', entry.citation, 'dictionary-citation', 'grc'));
    const context = element('div', null, 'dictionary-context-meaning');
    context.append(element('strong', 'Meaning in this course'), element('p', entry.courseMeaning)); detail.appendChild(context);
    const senses = section('Definitions');
    const list = element('ol');
    for (const sense of entry.senses || []) {
      const li = element('li');
      if (sense.labels?.length) li.appendChild(element('span', `(${sense.labels.join(', ')})`, 'dictionary-sense-labels'));
      li.appendChild(document.createTextNode(sense.definition));
      paragraphs(li, sense.constructions); list.appendChild(li);
    }
    senses.appendChild(list);
    if (entry.principalParts?.length) {
      const s = section('Principal parts');
      const table = element('table', null, 'dictionary-principal-parts');
      const head = element('thead'), tr = element('tr');
      for (const title of ['Principal part', 'Greek form', 'Voice']) { const th = element('th', title); th.scope = 'col'; tr.appendChild(th); }
      head.appendChild(tr); table.appendChild(head);
      const body = element('tbody');
      for (const part of entry.principalParts) {
        const row = element('tr'); row.append(element('td', part.label), element('td', part.form || '—', null, 'grc'), element('td', part.voice || '—')); body.appendChild(row);
      }
      table.appendChild(body); s.appendChild(table);
    }
    paragraphs(section('Etymology and word formation'), entry.etymology);
    paragraphs(section('Grammar'), entry.grammar);
    if (entry.usageNotes?.length) paragraphs(section('Usage and constructions'), entry.usageNotes);
    if (entry.relatedWords?.length) {
      const s = section('Related words'); const links = element('div', null, 'dictionary-related');
      for (const related of entry.relatedWords) { const link = entryLink(related); link.title = related.meaning; links.appendChild(link); } s.appendChild(links);
    }
    const lessons = section('Lessons');
    const links = element('div', null, 'dictionary-related');
    for (const lesson of entry.lessons || []) links.appendChild(safeLink(`${lesson.numberLabel}: ${lesson.title}`, `lesson.html?lesson=${lesson.slug.replace('lesson-', '')}&page=1`));
    lessons.appendChild(links);
    if (entry.references?.length) {
      const s = section('Full lexical references');
      s.appendChild(element('p', 'LSJ covers a wider historical range than this Attic course. Its original period, genre, and grammatical labels are retained.', 'dictionary-source-note'));
      for (const ref of entry.references) {
        const box = element('details', null, 'dictionary-reference'); box.appendChild(element('summary', ref.title));
        if (ref.introduction) box.appendChild(element('p', ref.introduction));
        for (const para of ref.paragraphs || []) box.appendChild(element('p', `${para.label ? `${para.label}. ` : ''}${para.text}`));
        box.appendChild(safeLink('Open reference source', ref.url)); s.appendChild(box);
      }
    }
    const sources = section('Sources and attribution');
    const items = element('ul');
    for (const source of entry.sources || []) { const li = element('li'); li.appendChild(safeLink(source.title, source.url)); li.appendChild(document.createTextNode(` — ${source.license}`)); items.appendChild(li); }
    sources.appendChild(items);
    sources.appendChild(safeLink('Creative Commons Attribution–ShareAlike 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'));
    heading.focus({preventScroll: true});
  }
  async function openEntry(key, push = false) {
    detailController?.abort(); detailController = new AbortController();
    const controller = detailController; selectedKey = key;
    if (push) history.pushState({}, '', stateURL(key));
    tableWrap.hidden = true; paginationEl.hidden = true; detail.hidden = false;
    if (lessonReturnBar) lessonReturnBar.hidden = true;
    detailHeader(); const loading = element('p', 'Loading full entry…'); loading.role = 'status'; detail.appendChild(loading);
    detail.scrollIntoView({block: 'start', behavior: 'instant'});
    try {
      let entry = detailCache.get(key);
      if (!entry) {
        const response = await fetch(`/api/dictionary?entry=${encodeURIComponent(key)}`, {signal: controller.signal});
        if (!response.ok) throw new Error(response.status === 404 ? 'This entry could not be found.' : 'The full entry could not be loaded.');
        const data = await response.json(); if (!data.ok || !data.entry) throw new Error('The full entry could not be loaded.');
        entry = data.entry; detailCache.set(key, entry);
      }
      if (controller.signal.aborted || selectedKey !== key) return;
      renderDetail(entry);
    } catch (error) {
      if (controller.signal.aborted) return;
      detailHeader(); const message = element('p', `${error.message} Your search results are still available.`); message.role = 'alert'; detail.appendChild(message);
      const retry = element('button', 'Try again', 'secondary-button'); retry.type = 'button'; retry.addEventListener('click', () => openEntry(key)); detail.appendChild(retry);
    }
  }
  function restoreURL() {
    const url = new URL(location.href); if (searchInput) searchInput.value = url.searchParams.get('search') || '';
    currentPage = Math.max(1, Number.parseInt(url.searchParams.get('page'), 10) || 1);
    render(); const key = url.searchParams.get('entry'); if (key) openEntry(key); else showResults(false, false);
  }
  window.addEventListener('popstate', restoreURL);
  detail.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); showResults(true); } });


  function normalizeForSearch(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("el-GR")
      .trim();
  }

  function clearElement(element) {
    if (element) {
      element.textContent = "";
    }
  }

  function appendTextCell(row, text, className, lang) {
    const cell = document.createElement("td");

    if (className) {
      cell.className = className;
    }

    if (lang) {
      cell.lang = lang;
    }

    cell.textContent = text || "";
    cell.dataset.label = row.children.length === 0 ? (mode === "greek-english" ? "Greek entry" : "English meaning") : row.children.length === 1 ? (mode === "greek-english" ? "Part of speech" : "Greek entry") : row.children.length === 2 ? (mode === "greek-english" ? "English meaning" : "Part of speech") : "Lessons";
    row.appendChild(cell);
    return cell;
  }

  function formatLessons(lessons) {
    if (!Array.isArray(lessons) || !lessons.length) {
      return "";
    }

    const labels = lessons
      .map((lesson) => lesson.numberLabel || lesson.title || "")
      .filter(Boolean);

    return labels.length ? `Lessons ${labels.join(", ").replace(/Lesson\s+/g, "")}` : "";
  }

  function expandedEnglishEntries() {
    const groups = new Map();

    entries.forEach((entry) => {
      const meanings = Array.isArray(entry.meanings) && entry.meanings.length
        ? entry.meanings
        : [entry.definition];

      meanings.forEach((meaning) => {
        const key = normalizeForSearch(meaning);

        if (!key) {
          return;
        }

        const group = groups.get(key) || {
          meaning,
          entries: [],
          lessons: [],
          searchText: "",
        };

        group.entries.push(entry);
        group.lessons.push(...(Array.isArray(entry.lessons) ? entry.lessons : []));
        groups.set(key, group);
      });
    });

    return Array.from(groups.values())
      .map((group) => {
        const seenLessons = new Set();
        group.lessons = group.lessons.filter((lesson) => {
          const key = lesson.slug || `${lesson.numberLabel}:${lesson.title}`;

          if (seenLessons.has(key)) {
            return false;
          }

          seenLessons.add(key);
          return true;
        });
        group.entries.sort((a, b) => a.citation.localeCompare(b.citation, "el-GR"));
        group.searchText = normalizeForSearch([
          group.meaning,
          ...group.entries.flatMap((entry) => [entry.citation, entry.definition, entry.lemma, ...(entry.forms || []), ...(entry.searchMeanings || [])]),
        ].join(" "));
        return group;
      })
      .sort((a, b) => a.meaning.localeCompare(b.meaning, "en-US"));
  }

  function greekEntries() {
    return entries
      .map((entry) => ({
        entry,
        searchGreekText: normalizeForSearch([entry.citation, entry.lemma, ...(entry.forms || [])].join(" ")),
        searchText: normalizeForSearch([
          entry.citation,
          entry.lemma,
          entry.definition,
          ...(entry.forms || []),
          ...(entry.meanings || []), ...(entry.searchMeanings || []),
        ].join(" ")),
      }))
      .sort((a, b) => a.entry.lemma.localeCompare(b.entry.lemma, "el-GR"));
  }

  function filteredRows() {
    const query = normalizeForSearch(searchInput?.value || "");
    const rows = mode === "english-greek" ? expandedEnglishEntries() : greekEntries();

    if (!query) {
      return rows;
    }

    const greekQuery = /[\u0370-\u03ff\u1f00-\u1fff]/.test(query);
    return rows.filter((row) => (greekQuery && row.searchGreekText ? row.searchGreekText : row.searchText).includes(query));
  }

  function renderGreekEntry(rowData) {
    const row = document.createElement("tr");
    const { entry } = rowData;

    const greek = appendTextCell(row, "", "dictionary-greek", "grc");
    greek.appendChild(entryLink(entry));
    appendTextCell(row, entry.partOfSpeech, "dictionary-word-class", null);
    appendTextCell(row, entry.definition, "", null);
    appendTextCell(row, formatLessons(entry.lessons), "dictionary-lessons", null);
    tableBody.appendChild(row);
  }

  function renderEnglishEntry(group) {
    const row = document.createElement("tr");
    const greekCell = document.createElement("td");

    appendTextCell(row, group.meaning, "", null);
    greekCell.className = "dictionary-greek dictionary-greek-list";
    greekCell.lang = "grc";

    group.entries.forEach((entry) => {
      const item = document.createElement("div");
      item.appendChild(entryLink(entry));
      greekCell.appendChild(item);
    });

    greekCell.dataset.label = "Greek entry";
    row.appendChild(greekCell);
    appendTextCell(row, Array.from(new Set(group.entries.map(entry => entry.partOfSpeech))).join(", "), "dictionary-word-class", null);
    appendTextCell(row, formatLessons(group.lessons), "dictionary-lessons", null);
    tableBody.appendChild(row);
  }

  function renderPagination(totalRows) {
    clearElement(paginationEl);

    if (!paginationEl || totalRows <= pageSize) {
      return;
    }

    const pageCount = Math.ceil(totalRows / pageSize);
    const previous = document.createElement("button");
    const next = document.createElement("button");
    const status = document.createElement("span");

    previous.type = "button";
    previous.className = "secondary-button";
    previous.textContent = "Previous";
    previous.disabled = currentPage === 1;
    previous.addEventListener("click", () => {
      currentPage = Math.max(1, currentPage - 1);
      render();
      history.replaceState({}, "", stateURL(null));
    });

    status.textContent = `Page ${currentPage} of ${pageCount}`;

    next.type = "button";
    next.className = "secondary-button";
    next.textContent = "Next";
    next.disabled = currentPage === pageCount;
    next.addEventListener("click", () => {
      currentPage = Math.min(pageCount, currentPage + 1);
      render();
      history.replaceState({}, "", stateURL(null));
    });

    paginationEl.append(previous, status, next);
  }

  function render() {
    if (!tableBody) {
      return;
    }

    const rows = filteredRows();
    const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
    currentPage = Math.min(currentPage, pageCount);
    const start = (currentPage - 1) * pageSize;
    const visibleRows = rows.slice(start, start + pageSize);

    clearElement(tableBody);

    visibleRows.forEach((row) => {
      if (mode === "english-greek") {
        renderEnglishEntry(row);
      } else {
        renderGreekEntry(row);
      }
    });

    if (statusEl) {
      const entryLabel = rows.length === 1 ? "entry" : "entries";
      statusEl.textContent = `${rows.length} ${entryLabel}`;
    }

    if (!rows.length) { const row = document.createElement("tr"); const cell = appendTextCell(row, "No matches. Try another Greek form or English meaning.", "dictionary-empty"); cell.colSpan = 4; tableBody.appendChild(row); }
    renderPagination(rows.length);
  }

  async function loadDictionary() {
    if (statusEl) {
      statusEl.textContent = "Loading vocabulary...";
    }

    try {
      const response = await fetch("/api/dictionary");

      if (!response.ok) {
        throw new Error(`Dictionary request failed with ${response.status}`);
      }

      const data = await response.json();
      entries = Array.isArray(data.entries) ? data.entries : [];
      restoreURL();
    } catch (error) {
      console.error("Failed to load dictionary", error);
      if (statusEl) {
        statusEl.textContent = "Vocabulary is unavailable right now.";
      }
    }
  }

  searchInput?.addEventListener("input", () => {
    currentPage = 1;
    if (selectedKey) showResults(false, false);
    render();
    history.replaceState({}, "", stateURL(null));
  });

  loadDictionary();
})();
