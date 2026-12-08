(function () {
  const escape = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#039;');
  const receiptKey = entries => entries.map(e => e.checkId).sort().join('|');
  function keepBest(entries, entry) {
    const previous = entries.get(entry.questionId);
    if (!previous?.result.passed || entry.result.passed) entries.set(entry.questionId, entry);
  }
  async function render({shell, activity, lessonSlug, returnTo, renderShell}) {
    const questions = activity.questions || [], session = window.xenophonAuth?.readSession();
    if (!session?.email) { renderShell('<p>Sign in to start Translation practice.</p>'); return; }
    const draftKey = `xenophon-translation-draft:${session.email}:${session.course?.id || ''}:${lessonSlug}:${activity.revision}`;
    const entries = new Map();
    let queue = [], index = 0, checking = false, previous, legacyComplete = false, savedResult, savedKey = '', saving = false;
    const completed = () => questions.every(q => entries.has(q.id));
    const allEntries = () => questions.map(q => entries.get(q.id)).filter(Boolean);
    const stats = () => {
      const right = allEntries().filter(e => e.result.passed).length;
      return {right, score:Math.round(right / questions.length * 100)};
    };
    const banner = () => legacyComplete ? '<p class="translation-completion-note">Your previously earned completion credit is preserved. You can use this practice for review.</p>' : '';
    function readDraft() { try { return JSON.parse(window.localStorage.getItem(draftKey) || 'null'); } catch { return null; } }
    function storeDraft(q, text) { try { window.localStorage.setItem(draftKey, JSON.stringify({questionId:q.id,text})); } catch {} }
    function clearDraft() { try { window.localStorage.removeItem(draftKey); } catch {} }
    function showCard() {
      const question = questions.find(q => q.id === queue[index]);
      if (!question) { showSummary(); return; }
      renderShell(`<section class="translation-practice-card" aria-label="Translation practice">
        ${banner()}
        <p class="eyebrow">Sentence ${questions.findIndex(q=>q.id===question.id) + 1} of ${questions.length} · ${question.direction === 'english-greek' ? 'English → Greek' : 'Greek → English'}</p>
        <p class="muted">${entries.size} of ${questions.length} sentences checked · ${stats().right} passed</p>
        ${previous ? '<section class="translation-previous" aria-label="Previous result"><h2>Previous result</h2><p data-previous-answer></p><p data-previous-feedback role="status"></p></section>' : ''}
        <form data-translation-practice-form><fieldset class="quiz-question"><legend>${escape(question.prompt)}</legend>
          ${window.xenophonTranslationExercises.render(question, 0, true)}
        </fieldset><div class="activity-submit-row"><button class="primary-button" type="submit">Check &amp; continue</button></div>
        <p data-check-status role="status"></p></form>
        <p class="muted">Each checked sentence is saved. You can stop and return later.</p>
        <a class="secondary-button" href="${escape(returnTo)}">Stop practice and return to lesson</a>
      </section>`);
      if (previous) {
        shell.querySelector('[data-previous-answer]').textContent = previous.text;
        window.xenophonTranslationExercises.feedback(shell.querySelector('[data-previous-feedback]'), previous.result);
      }
      const form = shell.querySelector('form'), input = form.querySelector('textarea'), button = form.querySelector('button[type="submit"]'), status = form.querySelector('[data-check-status]');
      const draft = readDraft();
      input.value = draft?.questionId === question.id ? draft.text : entries.get(question.id)?.text || '';
      const currentFeedback = form.querySelector('[data-translation-feedback]');
      if (entries.has(question.id)) window.xenophonTranslationExercises.feedback(currentFeedback, entries.get(question.id).result);
      input.addEventListener('input', () => {storeDraft(question, input.value);currentFeedback.textContent = '';});
      input.addEventListener('keydown', event => {
        if (event.key !== 'Enter' || event.shiftKey || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
        event.preventDefault();
        if (!event.repeat && !checking) form.requestSubmit();
      });
      form.addEventListener('submit', async event => {
        event.preventDefault();
        if (checking || !input.value.trim() || !form.reportValidity()) return;
        checking = true; input.readOnly = true; button.disabled = true; form.setAttribute('aria-busy','true');status.textContent = 'Checking your translation…';
        const text = input.value.trim().normalize('NFC');storeDraft(question, text);
        try {
          const data = await window.xenophonTranslationExercises.check('translation-practice', activity.translationRevision, [{questionId:question.id,text}], lessonSlug);
          const entry = {questionId:question.id,checkId:data.checkId || data.checkIds[0],text,result:data.results[0]};
          keepBest(entries, entry); previous = entry; clearDraft(); index++;
          checking = false;
          if (index < queue.length) showCard(); else await finishRound();
        } catch (error) {
          status.textContent = error.message || 'Could not check this sentence. Your answer is still here; try again.';
        } finally { checking = false; input.readOnly = false; button.disabled = false; form.removeAttribute('aria-busy'); }
      });
      input.focus();
    }
    async function saveResult() {
      const current = allEntries();
      if (!completed() || savedKey === receiptKey(current) || saving) return;
      saving = true;
      try {
        const data = await window.xenophonLessonProgress.recordActivityResult({lessonSlug,activityType:'translation-practice',activityRevision:activity.revision,
          answers:current.map(e=>({questionId:e.questionId,text:e.text})),translationCheckIds:current.map(e=>e.checkId)});
        if (!data) throw new Error('Your sentence checks are saved, but the final result could not be saved. Try saving again.');
        savedResult = data; savedKey = receiptKey(current);
      } finally { saving = false; }
    }
    async function finishRound() {
      showSummary('Saving your practice result…');
      try { await saveResult(); showSummary(); } catch (error) { showSummary(error.message); }
    }
    function showSummary(message = '') {
      const {right,score} = stats(), failed = questions.filter(q => entries.has(q.id) && !entries.get(q.id).result.passed);
      const saved = savedKey === receiptKey(allEntries()), passed = saved && savedResult?.passed;
      renderShell(`<section class="translation-practice-card" aria-label="Translation practice results">
        ${banner()}<h2>${saved ? passed ? 'Translation practice passed' : 'Review and retry' : 'Your sentence checks are saved'}</h2>
        <p>${entries.size} of ${questions.length} checked · ${right} passed · ${saved ? Number(savedResult.score) : score}%</p>
        <p>You need ${Number(activity.threshold) || 80}% after checking all sixteen sentences. Accent-only corrections do not lower your score.</p>
        <p data-practice-save-status role="status">${escape(message)}</p>
        <div class="activity-submit-row">${failed.length ? `<button type="button" class="primary-button" data-retry-sentences ${message === 'Saving your practice result…' ? 'disabled' : ''}>Retry ${failed.length} sentence${failed.length === 1 ? '' : 's'}</button>` : ''}
          ${!saved ? `<button type="button" class="secondary-button" data-save-practice ${message === 'Saving your practice result…' ? 'disabled' : ''}>Save result</button>` : ''}
          <a class="secondary-button" href="${escape(returnTo)}">Return to lesson</a></div>
        <details class="translation-review"><summary>Review your checked sentences</summary>${questions.filter(q=>entries.has(q.id)).map(q=>`<section class="quiz-question"><h3>${escape(q.prompt)}</h3><p>${escape(entries.get(q.id).text)}</p><p data-review-result="${escape(q.id)}"></p></section>`).join('')}</details>
      </section>`);
      for (const question of questions) {
        const el = shell.querySelector(`[data-review-result="${question.id}"]`);
        if (el) window.xenophonTranslationExercises.feedback(el, entries.get(question.id).result);
      }
      shell.querySelector('[data-retry-sentences]')?.addEventListener('click', () => {queue = failed.map(q=>q.id);index = 0;previous = undefined;showCard();});
      shell.querySelector('[data-save-practice]')?.addEventListener('click', async event => {event.currentTarget.disabled = true;await finishRound();});
    }
    renderShell('<p role="status">Loading your saved Translation practice…</p>');
    try {
      const response = await fetch('/api/translation-practice-progress', {method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({lessonSlug,revision:activity.revision,email:session.email,password:window.xenophonAuth.readVisiblePassword(session.email)})});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not load saved practice.');
      for (const entry of data.entries || []) if (questions.some(q=>q.id===entry.questionId)) keepBest(entries, entry);
      legacyComplete = Boolean(data.legacyComplete);
      savedResult = data.savedResult; savedKey = data.savedResult?.translationCheckIds?.slice().sort().join('|') || '';
      queue = questions.filter(q=>!entries.has(q.id)).map(q=>q.id);index = 0;
      if (queue.length) showCard(); else await finishRound();
    } catch (error) {
      renderShell(`<p role="alert">${escape(error.message)} Your saved answers have been kept.</p><button type="button" class="primary-button" data-reload-practice>Try again</button>`);
      shell.querySelector('[data-reload-practice]')?.addEventListener('click',()=>render({shell,activity,lessonSlug,returnTo,renderShell}));
    }
  }
  window.xenophonTranslationPractice = {render,keepBest,receiptKey};
}());
