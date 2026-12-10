(function () {
  const escape=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#039;');
  async function render({shell,activity,lessonSlug,renderShell}) {
    shell.translationListDispose?.();
    window.xenophonGreekKeyboard?.close?.();
    const controller=new AbortController(),signal=controller.signal;
    let disposed=false;
    shell.translationListDispose=()=>{disposed=true;controller.abort();};
    const session=window.xenophonAuth?.readSession(),questions=[...(activity.questions||[])].sort((a,b)=>Number(a.direction==='english-greek')-Number(b.direction==='english-greek'));
    if(!session?.email){renderShell('<p>Sign in to use Translation Exercises.</p>');return;}
    const auth={email:session.email,password:window.xenophonAuth.readVisiblePassword(session.email),lessonSlug,revision:activity.revision};
    const draftKey=`translation-list:${session.email}:${session.course?.id||''}:${activity.revision}`;
    let drafts={};try{drafts=JSON.parse(window.localStorage.getItem(draftKey)||'{}');}catch{}
    const keepDrafts=()=>{try{window.localStorage.setItem(draftKey,JSON.stringify(drafts));}catch{}};
    let attemptId='',restartBusy=false,restartError='',stateVersion=0,revealed=0,reviewEpoch=0,savedResult,savedKey='',saving=false,saveError='',legacyComplete=false;
    const rows=[],groups=new Map();
    const textOf=row=>row.input.value.trim().normalize('NFC');
    const valid=row=>row.entry && row.entry.text===textOf(row) && row.entry.token===row.token;
    const allValid=()=>rows.length===16 && rows.every(valid);
    const key=()=>`${stateVersion}:`+rows.map(row=>valid(row)?row.entry.checkId:'dirty').join('|');
    const token=()=>window.crypto.randomUUID();
    async function request(body){
      const response=await fetch('/api/translation-practice-progress',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...auth,answerAttemptId:attemptId,...body})});
      const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'Could not save your answer. Try again.');return data;
    }
    function persist(row){
      if(row.entry)return Promise.resolve();
      clearTimeout(row.timer);
      row.persisting=row.persisting.catch(()=>{}).then(async()=>{
        const text=textOf(row),currentToken=row.token;
        if(row.serverToken===currentToken && row.serverText===text)return;
        const data=await request({action:'draft',questionId:row.question.id,text,token:currentToken,previousToken:row.serverToken});
        row.serverToken=currentToken;row.serverText=text;stateVersion=Math.max(stateVersion,data.answerStateVersion);
      });return row.persisting;
    }
    function feedback(row,result){
      row.item.querySelector('[data-greek-keyboard-trigger]')?.setAttribute('disabled','');
      row.input.dataset.greekKeyboardAutoshow='false';
      const breathing=(result.breathingErrors||[]).map(v=>v.replace(/\s*\(correct.*$/u,''));
      const accents=(result.accentCorrections||[]).filter(v=>!breathing.includes(v));
      row.feedback.innerHTML=`<strong class="${result.passed?'is-correct':'is-wrong'}">${result.passed?'✓ Correct':'✕ Incorrect'}</strong>`+
        (!result.passed?`<p>${escape(result.feedback.trim().split(/\s+/u).slice(0,25).join(' '))}</p><p>Corrected translation: <span ${row.question.direction==='english-greek'?'class="greek-text" lang="grc"':''}>${escape(result.correctedTranslation||'')}</span></p>`:'')+
        (breathing.length?`<p class="translation-marks">Breathing: ${escape(breathing.join('; '))}</p>`:'')+
        (accents.length?`<p class="translation-marks">Accents: ${escape(accents.join('; '))}</p>`:'');
    }
    function update(){
      if(disposed)return;
      for(const [direction,group] of groups){const count=rows.filter(row=>row.question.direction===direction&&valid(row)).length;group.progress.textContent=`${direction==='greek-english'?'Greek to English':'English to Greek'}: ${count} of 8`;}
      const footer=shell.querySelector('[data-list-completion]');
      if(!footer)return;
      if(!allValid()){
        const count=rows.filter(valid).length;
        footer.textContent=rows.length===16?`${count} of 16 sentences checked.`:'';
        return;
      }
      if(savedKey===key() && savedResult){
        footer.textContent=`All 16 sentences checked. Grade: ${Number(savedResult.score)}%. ${savedResult.passed?'Passing grade recorded.':`You need ${Number(activity.threshold)||80}%. Review the answers below before starting another attempt.`}`;
      }else if(saveError){footer.innerHTML=`<span>${escape(saveError)}</span> <button type="button" class="secondary-button" data-retry-grade>Retry saving grade</button>`;footer.querySelector('button').addEventListener('click',()=>{saveError='';saveGrade();});}
      else footer.textContent='All 16 sentences checked. Recording your grade…';
      const restart=document.createElement('button');restart.type='button';restart.className='secondary-button';restart.textContent='Start Over';restart.disabled=restartBusy||savedKey!==key();restart.dataset.startOver='';
      footer.append(document.createElement('br'),restart);
      const note=document.createElement('span');note.className='translation-restart-note';note.textContent=restartError || 'Starting over keeps previously recorded attempts and grades.';footer.append(note);
      restart.addEventListener('click',async()=>{
        if(restartBusy||!window.confirm('Clear this attempt and begin all 16 sentences again?'))return;
        restartBusy=true;restart.disabled=true;
        try{await request({action:'restart'});drafts={};keepDrafts();if(!disposed)await render({shell,activity,lessonSlug,renderShell});}
        catch{restartError='Could not start a new attempt. Your current attempt is kept. Try again.';}
        finally{restartBusy=false;if(!disposed)update();}
      });
    }
    async function saveGrade(){
      if(disposed||!allValid()||saving||savedKey===key())return;
      saving=true;const snapshot=key();saveError='';update();
      try{
        const result=await window.xenophonLessonProgress.recordActivityResult({lessonSlug,activityType:'translation-practice',activityRevision:activity.revision,answerStateVersion:stateVersion,answerAttemptId:attemptId,
          answers:rows.map(row=>({questionId:row.question.id,text:row.entry.text})),translationCheckIds:rows.map(row=>row.entry.checkId)});
        if(!result)throw new Error('Your answers are saved, but the grade could not be recorded. Try again.');
        if(!disposed&&snapshot===key()&&allValid()){savedResult=result;savedKey=snapshot;document.dispatchEvent(new Event('translation-exercises-state-changed'));}
      }catch(error){if(snapshot===key())saveError=error.message;}
      finally{saving=false;update();if(!disposed&&allValid()&&snapshot!==key())saveGrade();}
    }
    function appendQuestion(index,entry){
      if(disposed||index>=16||index!==rows.length)return;
      const question=questions[index],direction=question.direction;
      let group=groups.get(direction);
      if(!group){
        const section=document.createElement('section');section.className='translation-direction';
        section.innerHTML=`<h3>${direction==='greek-english'?'Translate Greek to English:':'Translate English to Greek:'}</h3><p class="muted translation-list-progress" aria-live="polite"></p><ol class="translation-sentence-list"></ol>`;
        shell.querySelector('[data-expanding-translations]').append(section);group={list:section.querySelector('ol'),progress:section.querySelector('p')};groups.set(direction,group);
      }
      const item=document.createElement('li'),inputId=`translation-list-${index}`,greek=direction==='english-greek';
      item.className='translation-list-item';item.dataset.questionId=question.id;
      item.innerHTML=`<form><fieldset class="quiz-question"><legend>${escape(question.prompt.replace(/^Translate into (?:English|Ancient Greek):\s*/u,''))}</legend>
        ${greek?`<button class="secondary-button translation-keyboard-button" type="button" data-greek-keyboard-target="${inputId}" data-greek-keyboard-trigger>Greek Keyboard</button>`:''}
        <textarea id="${inputId}" aria-label="Sentence ${index+1} ${greek?'Greek':'English'} translation" rows="2" maxlength="600" required lang="${greek?'grc':'en'}" class="${greek?'greek-input':''}" data-greek-keyboard-autoshow="false" spellcheck="false" autocomplete="off" enterkeyhint="send"></textarea>
        <button class="primary-button" type="submit">Check</button><div class="translation-inline-feedback" aria-live="polite"></div></fieldset></form>`;
      group.list.append(item);
      const row={question,item,input:item.querySelector('textarea'),button:item.querySelector('button[type=submit]'),feedback:item.querySelector('[aria-live]'),token:entry?.token||token(),serverToken:entry?.token||null,serverText:entry?.text||'',persisting:Promise.resolve(),checking:false,timer:null,entry:entry?.result?entry:null};
      row.input.value=entry?.text||'';rows.push(row);revealed=rows.length;
      if(row.entry){feedback(row,row.entry.result);row.input.readOnly=true;row.button.disabled=true;delete drafts[question.id];keepDrafts();}
      const local=drafts[question.id];
      if(!row.entry && local && (local.text!==row.serverText||local.token!==row.serverToken)){
        row.input.value=local.text;row.token=local.token;row.entry=null;row.timer=setTimeout(()=>persist(row).catch(()=>{}),250);
      }
      row.input.addEventListener('input',()=>{
        if(row.entry||row.checking){row.input.value=row.entry?.text ?? row.checkingText;return;}
        row.token=token();savedResult=undefined;savedKey='';saveError='';
        drafts[question.id]={text:row.input.value,token:row.token};keepDrafts();row.feedback.textContent='';
        update();
        clearTimeout(row.timer);row.timer=setTimeout(()=>persist(row).catch(()=>{}),350);
      });
      row.input.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.shiftKey&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!event.isComposing){event.preventDefault();if(!event.repeat&&!row.checking)row.item.querySelector('form').requestSubmit();}});
      row.item.querySelector('form').addEventListener('submit',async event=>{
        event.preventDefault();if(row.checking||row.entry)return;
        if(!textOf(row)){row.feedback.textContent='Enter an answer first.';return;}
        row.checkingText=row.input.value;row.checking=true;row.input.readOnly=true;row.button.disabled=true;row.item.querySelector('[data-greek-keyboard-trigger]')?.setAttribute('disabled','');row.item.setAttribute('aria-busy','true');row.feedback.textContent='Checking…';
        const epoch=reviewEpoch,wasLast=index===rows.length-1,text=textOf(row),currentToken=row.token;
        try{
          await persist(row);
          const response=await window.xenophonTranslationExercises.check('translation-practice',activity.translationRevision,[{questionId:question.id,text}],lessonSlug,{answerToken:currentToken,answerAttemptId:attemptId});
          if(disposed)return;
          window.xenophonGreekKeyboard?.close?.();
          if(textOf(row)!==text||row.token!==currentToken||!Number.isSafeInteger(response.answerStateVersion))throw new Error('Your answer changed. Check it again.');
          stateVersion=Math.max(stateVersion,response.answerStateVersion);
          row.entry={questionId:question.id,text,token:currentToken,checkId:response.checkId,result:response.results[0]};
          feedback(row,row.entry.result);delete drafts[question.id];keepDrafts();
          if(index===rows.length-1&&rows.length<16){
            appendQuestion(rows.length);update();
            const active=document.activeElement;
            if(wasLast&&epoch===reviewEpoch&&(active===row.input||active===row.button||active===document.body)){
              const next=rows[index+1].input;next.focus({preventScroll:true});row.feedback.scrollIntoView({block:'nearest',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
            }
          }
          update();await saveGrade();
        }catch(error){if(!disposed){row.entry=null;row.feedback.textContent='Could not check this answer. Your text is kept. Try Check again.';update();}}
        finally{if(!disposed)window.xenophonGreekKeyboard?.close?.();row.checking=false;row.input.readOnly=Boolean(row.entry);row.button.disabled=Boolean(row.entry);if(!row.entry)row.item.querySelector('[data-greek-keyboard-trigger]')?.removeAttribute('disabled');row.item.removeAttribute('aria-busy');}
      });
    }
    renderShell('<div role="status">Loading Translation Exercises…</div>');
    try{
      const data=await request({});if(disposed)return;
      attemptId=data.answerAttemptId;stateVersion=data.answerStateVersion;legacyComplete=Boolean(data.legacyComplete);savedResult=data.savedResult;
      renderShell('<div class="translation-expanded-list" data-expanding-translations></div><p class="translation-list-completion" data-list-completion role="status"></p><p class="muted" data-legacy-credit></p>');
      const count=Math.max(1,Math.min(16,Number(data.revealed)||1));
      for(let i=0;i<count;i++)appendQuestion(i,(data.entries||[]).find(e=>e.questionId===questions[i].id));
      if(legacyComplete)shell.querySelector('[data-legacy-credit]').textContent='Previously earned completion credit is preserved.';
      if(allValid()&&savedResult?.answerStateVersion===stateVersion)savedKey=key();
      update();await saveGrade();
      const reviewing=()=>{reviewEpoch++;};
      window.addEventListener('wheel',reviewing,{passive:true,signal});window.addEventListener('touchstart',reviewing,{passive:true,signal});
      shell.addEventListener('pointerdown',event=>{if(!event.target.closest('form')?.querySelector('textarea')?.readOnly)reviewEpoch++;},{signal});
    }catch(error){if(!disposed){renderShell('<p role="alert">Could not load saved exercises. Your answers are kept.</p><button type="button" class="primary-button" data-retry-list>Try again</button>');shell.querySelector('button').addEventListener('click',()=>render({shell,activity,lessonSlug,renderShell}));}}
  }
  window.xenophonTranslationPractice={render};
}());
