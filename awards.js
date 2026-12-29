(() => {
  const auth = window.xenophonAuth;
  const session = () => auth?.readSession();
  const account = () => {
    const user = session();
    if (!user?.email || user.professorPreview || user.activeRole === "professor") return "";
    return user.email.toLowerCase() + ":" + (user.course?.code || "");
  };
  const board = document.querySelector("#awards");
  const tools = window.xenophonAchievements;
  const key = name => "xenophon-awards-v1:" + account() + ":" + name;
  function read(name, fallback) {
    try { return JSON.parse(localStorage.getItem(key(name))) ?? fallback; }
    catch { return fallback; }
  }
  function write(name,value) {
    localStorage.setItem(key(name),JSON.stringify(value));
  }
  const base = "assets/awards/";
  const coin = '<img src="assets/awards/drachma.webp" alt="Owl drachma">';
  let timer, running, wordTimer, metrics, showAll = false;
  function toast() {
    let box = document.querySelector(".award-toast");
    if (!box) {
      box = document.createElement("div");
      box.className = "award-toast";
      box.setAttribute("role","status");
      document.body.append(box);
    }
    box.hidden = false;
    box.innerHTML = coin + "<span>Practice complete<br><b>+1 drachma</b></span>";
    clearTimeout(timer);
    timer = setTimeout(()=>box.hidden=true,3600);
  }

  function queue(row) {
    if (!account()) return;
    const pending = read("pending",[]);
    pending.push({...row,id:crypto.randomUUID()});
    write("pending",pending);
  }

  // Retry unsent local rounds on the dashboard. A repeat upload has the same
  // primary key even after a lost response or an immediate page change.
  async function flush() {
    const owner = account();
    if (!owner) return;
    do {
      const receipts = read("pending",[]).slice(0,100);
      const email = session().email;
      const response = await fetch("/api/awards",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({email,password:auth.readVisiblePassword(email),receipts})
      });
      if (!response.ok) throw new Error("Could not sync awards");
      const data = await response.json();
      if (owner !== account()) return;
      const sent = new Set(receipts.map(r=>r.id));
      write("pending",read("pending",[]).filter(r=>!sent.has(r.id)));
      write("cache",data);
      if (board) render(data,true);
    } while (read("pending",[]).length);
  }
  function sync() {
    if (!account()) return;
    const owner = account();
    if (running && running.owner !== owner) running = null;
    if (running) return running;
    running = flush().catch(()=>{
      if (account() !== owner) return;
      const status = board?.querySelector("[data-award-status]");
      if (status) status.innerHTML = 'Showing saved awards. <button type="button" data-retry>Retry sync</button>';
    }).finally(()=>{ if (running?.owner===owner) running=null; });
    running.owner = owner;
    return running;
  }

  function record(row) {
    if (!account()) return;
    queue(row);
    if (row.kind!=="mastery" && (row.kind!=="unit" || row.section.endsWith("-practice") || row.section==="letters-matching")) toast();
    sync();
  }
  function known(word) {
    if (!account() || !word || !/[\u0370-\u03ff\u1f00-\u1fff]/u.test(word)) return;
    const form = word.trim().normalize("NFC");
    if (form.length > 300) return;
    const known = read("known",[]);
    if (known.includes(form)) return;
    queue({kind:"words",words:[form]});
    write("known",[...known,form]);
    clearTimeout(wordTimer);
    wordTimer = setTimeout(sync,2000);
  }
  function saved(payload,progress) {
    if (!account() || !progress?.metrics?.earnedAtBySlug) return;
    const before = read("cache",session().progress?.metrics || {});
    const data = progress.metrics;
    if (data.practiceSessions >= (before.practiceSessions || 0) || before.unitSections == null) write("cache",data);
    if (payload.action === "activity_passed" && (payload.practiceRound || payload.activityType==="translation-practice") &&
        payload.practiceRound !== "incomplete" && data.practiceSessions > (before.unitSections == null ? 0 : before.practiceSessions)) toast();
  }

  function connect(user) {
    if (!board) return;
    const current = user.progress?.metrics;
    const cached = read("cache",null);
    const data = current?.unitSections != null && (!cached || current.practiceSessions >= cached.practiceSessions) ? current : cached;
    if (user.professorPreview) {
      render(user.previewProgress || {},false);
      return;
    }
    if (!account()) return;
    if (!metrics || metrics.owner !== account()) {
      showAll = false;
      render(data || (current?.practiceSessions != null ? {...current,completedLessons:user.progress.completedLessons} : {}),false);
      // Earlier Principal Parts practice is already scoped to this learner.
      const sessions = window.xenophonPrincipalPartsProgress?.getRecord()?.practiceSessions || [];
      if (!read("imported",false)) {
        for (const round of sessions) if (!round.awardRecorded && round.total===5) queue({kind:"principal",total:5});
        write("imported",true);
      }
    }
    sync();
  }
  window.xenophonAwards = {connect,record,known,saved,sync};
  window.addEventListener("online",sync);
  if (!board) return;

  const catalog = tools.getAchievementCatalog();
  const picture = item => '<img src="'+base+item.imageFilename+'" alt="">';
  const button = (action,text) => '<button type="button" data-'+action+'>'+text+'</button>';
  const panel = document.createElement("dialog");
  panel.className = "award-dialog";
  panel.setAttribute("aria-labelledby","award-title");
  document.body.append(panel);

  function open(content) {
    panel.innerHTML = '<button type="button" class="aw-close" aria-label="Close" data-close>×</button>'+content;
    if (!panel.open) panel.showModal();
    panel.scrollTop=0;
  }
  function explain() {
    open(`<div class="aw-guide"><div class="aw-k">Student guide</div><h2 id="award-title">How awards work</h2>
      <p><b>One session, one drachma.</b> Finish a Unit 0 drill, Quick Drills set, flashcard deck, topic or vocabulary practice, grammar set, Translation Exercises, Principal Parts round or module refresher. A fresh round earns another coin. Every drachma is yours to keep.</p>
      <p>Mistakes are part of practice. You can earn a coin without a perfect score. Reopening a result or resubmitting the same round earns no extra coin. Tests and exams count toward course progress.</p>
      <p><b>Five bronze milestones.</b> Learn the alphabet, finish Lesson 1, translate in both directions, build your vocabulary and translate Greek readings.</p>
      <p><b>Four silver medals.</b> Complete each 12-lesson module, including its required exam.</p>
      <p><b>One gold medal.</b> Earn all four silvers to become a Student of Socrates. Optional medals and coins have no effect on your grade or graduation.</p>
      ${button("close","Back to my awards")}</div>`);
  }
  function detail(item,fresh=false) {
    const got = tools.meetsCriteria(item,metrics);
    const extra = item.sortOrder === 3 ? (metrics.vocabularyMastered||0)+" of 100 words" :
      item.sortOrder === 4 ? (metrics.readingsSubmitted||0)+" of 24 readings" : "";
    open(`<div class="aw-detail">${picture(item)}
      <div class="aw-k">${fresh?"Just earned":got?"Earned":"To earn"} · ${item.tier} · ${item.group}</div>
      <h2 id="award-title">${item.label}</h2>
      ${item.tier==="silver"?'<p lang="grc">'+item.caption+'</p>':""}
      <p>${got && item.tier==="gold"?"You’ve completed all 48 lessons of Learn Ancient Greek with Xenophon.":item.description}</p>
      ${!got && extra?'<p>'+extra+'</p>':""}
      ${fresh && item.tier==="gold"?'<p>All four silver medals are yours.</p>':""}
      ${button("close","Back to my awards")}</div>`);
  }
  function goal() {
    const {unitSections=0,completedLessons:done=[],blocks}=metrics;
    if (!done.length && unitSections<7) return [0,unitSections,7,"sections mastered","Complete all seven sections of Unit 0."];
    if (!done.includes("lesson-1")) return [1,0,1,"lessons complete","Complete Lesson 1, Xenophon at Home."];
    const i = blocks.findIndex(b=>!b.complete);
    const missing = blocks[i].missing;
    return [i+5,12-missing.length,12,"lessons complete",missing.length ?
      (missing.length===1 && i>0 ? "Finish Lesson "+missing[0]+" to earn "+catalog[i+5].label+"." : "Continue with Lesson "+missing[0]+".") : "Pass the Module I exam to earn Wisdom."];
  }
  function render(data,celebrate) {
    metrics = {...tools.normalizeProgressMetrics(data),owner:account()};
    const earned = tools.computeEarnedAchievements(metrics);
    const coins = Number(metrics.practiceSessions)||0;
    const total = coins.toLocaleString()+" "+(coins===1?"drachma":"drachmas");
    const summary = document.querySelector("[data-start-practice]");
    if (summary) summary.textContent = coins;
    const vocab = document.querySelector("[data-start-vocabulary]");
    if (vocab) vocab.textContent = metrics.vocabularyMastered || 0;
    let hero;
    if (metrics.fullCourseCompleted) {
      hero = `<div class="aw-final">${picture(catalog[9])}<div><div class="aw-k">Course complete · Gold</div>
        <h3>Student of Socrates</h3><p>From Xenophon at Home to the trial of Socrates, you’ve finished all 48 lessons.</p>
        <div class="aw-total-small">${coin}${total} earned in practice</div></div></div>`;
    } else {
      const [id,n,max,unit,tip]=goal(), next=catalog[id];
      hero = `<div class="aw-total">${coin}<div><div class="aw-k">Practice rewards</div>
        <div class="aw-amount"><strong>${coins.toLocaleString()}</strong> ${coins===1?"drachma":"drachmas"}</div>
        <p>One for every practice session you finish.</p></div></div>
        <div class="aw-goal">${picture(next)}<div><div class="aw-k">Up next · ${next.tier==="silver"?next.group:next.caption}</div>
        <h3>${next.label} ${next.tier==="silver"?'<i lang="grc">'+next.caption+'</i>':""}</h3><p>${tip}</p>
        <progress aria-label="${next.label}" value="${n}" max="${max}"></progress><span>${n} of ${max} ${unit}</span></div></div>`;
    }
    const shown = showAll ? catalog : earned;
    const focus = board.contains(document.activeElement) ? document.activeElement.dataset : {};
    const focused = focus.tab ? '[data-tab="'+focus.tab+'"]' : focus.medal ? '[data-medal="'+focus.medal+'"]' : "rules" in focus ? "[data-rules]" : null;
    board.innerHTML = `<div class="aw-heading"><h2>My awards</h2>${button("rules","How awards work")}</div>
      <div class="aw-hero">${hero}</div>
      <div class="aw-heading"><h3>My medals</h3><div class="aw-tabs">
      <button type="button" data-tab="earned" aria-pressed="${!showAll}">Earned (${earned.length})</button>
      <button type="button" data-tab="all" aria-pressed="${showAll}">All 10</button></div></div>
      <div class="aw-list">${shown.map(item=>`<button type="button" class="aw-tile" data-medal="${item.sortOrder}">
        ${picture(item)}<span class="aw-k">${item.tier} · ${item.group}</span>
        <span class="aw-name">${item.label}</span><span>${showAll?(tools.meetsCriteria(item,metrics)?"✓ Earned":"To earn"):item.caption}</span></button>`).join("") ||
        '<p class="aw-empty">Your medals will appear here. Select All 10 to explore the collection.</p>'}</div>
      <p class="aw-foot" data-award-status role="status">${shown.length?(showAll?"Select a medal to see how to earn it.":"Most recent first. Select a medal to see it up close."):""}</p>`;
    if (focused) board.querySelector(focused)?.focus({preventScroll:true});
    if (celebrate && account()) {
      const seen = read("seen",null);
      const fresh = earned.find(item=>!seen?.includes(item.slug));
      write("seen",earned.map(item=>item.slug));
      if (seen && fresh && !panel.open) detail(fresh,true);
    }
  }

  panel.addEventListener("click",e=>{if(e.target===panel || e.target.closest("[data-close]")) panel.close();});
  board.addEventListener("click",e=>{
    const target=e.target.closest("button")?.dataset;
    if (!target) return;
    if ("rules" in target) explain();
    if ("retry" in target) sync();
    if ("medal" in target) detail(catalog[Number(target.medal)]);
    if (target.tab) {showAll=target.tab==="all"; render(metrics,false);}
  });
  window.addEventListener("pageshow",e=>{if(e.persisted)sync();});
})();
