import fs from 'node:fs';import assert from 'node:assert/strict';import {randomUUID}from 'node:crypto';import {createRequire}from 'node:module';
const require=createRequire(import.meta.url),{chromium}=require('/Users/tomalston/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out='docs/reports/translation-exercises-rollout-2026-12-10/browser';fs.mkdirSync(out,{recursive:true});
const lessons=JSON.parse(fs.readFileSync(out+'/../preview-content.json')),privateBank=JSON.parse(fs.readFileSync('content/grammar-translations.json')).lessons;
const base=process.env.TRANSLATION_BROWSER_BASE||'http://127.0.0.1:8768',live=base.startsWith('https:'),states=new Map(),history=[],report={status:'running',live,lessons:[],fullAttempts:[],mobile:[],errors:[],productionWrites:0};
const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}),ctx=await browser.newContext({viewport:{width:1440,height:1000}});
await ctx.addInitScript(()=>{if(!localStorage.getItem('learn-greek-session'))localStorage.setItem('learn-greek-session',JSON.stringify({email:'rollout-review@example.invalid',name:'Rollout Review',roles:['student'],activeRole:'student',progress:{currentLessonId:'lesson-48',passedQuizRevisions:{'lesson-12':['lesson-12-final-v1','module-1-exam-v1']}}}));});
if(!live){const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'};
await ctx.route(base+'/**',async route=>{let path=new URL(route.request().url()).pathname;if(path==='/')path='/index.html';if(path.includes('..'))return route.abort();try{await route.fulfill({body:fs.readFileSync('dist'+path),contentType:mime[path.slice(path.lastIndexOf('.'))]||'application/octet-stream'});}catch{await route.fulfill({status:404,body:'Missing asset'});}});}
await ctx.route('**/api/**',async route=>{
 const req=route.request(),url=new URL(req.url()),path=url.pathname;
 if(path==='/api/lesson-content'){if(live)return route.continue();return route.fulfill({json:{content:lessons[url.searchParams.get('slug')],source:'canonical_database'}});}
 if(path==='/api/lesson-metadata')return route.fulfill({json:{lessons:[]}});
 if(path==='/api/site-settings')return route.fulfill({json:{settings:{lessonAccess:'open',translationEnabled:true}}});
 if(req.method()==='POST'){
  const b=req.postDataJSON(),slug=b.lessonSlug;
  if(path==='/api/translation-practice-progress'){
   let state=states.get(slug);if(!state){state={answerAttemptId:randomUUID(),answerStateVersion:0,entries:[],revealed:1};states.set(slug,state);}
   if(b.action==='draft'){const old=state.entries.find(e=>e.questionId===b.questionId);if(old)Object.assign(old,{text:b.text,token:b.token});else state.entries.push({questionId:b.questionId,text:b.text,token:b.token});state.answerStateVersion++;}
   if(b.action==='restart'){history.push(structuredClone(state));state={answerAttemptId:randomUUID(),answerStateVersion:0,entries:[],revealed:1};states.set(slug,state);}
   return route.fulfill({json:state});
  }
  if(path==='/api/translation-check'){
   const state=states.get(slug),answer=b.answers[0],entry=state.entries.find(e=>e.questionId===answer.questionId),q=privateBank[slug].questions.find(q=>q.id===answer.questionId),checkId=randomUUID();
   assert.equal(entry.text,answer.text);assert.equal(entry.token,b.answerToken);const passed=answer.text!=='wrong';const result={questionId:q.id,passed,feedback:passed?'Correct':'Check the subject of this sentence.',accentCorrections:[],breathingErrors:[],...(!passed?{correctedTranslation:q.direction==='english-greek'?q.greek:q.english}:{})};
   Object.assign(entry,{checkId,result});state.revealed=Math.min(16,state.revealed+1);state.answerStateVersion++;
   return route.fulfill({json:{checkId,results:[result],answerStateVersion:state.answerStateVersion,answerAttemptId:state.answerAttemptId}});
  }
  if(path==='/api/lesson-progress'&&b.action==='activity_passed'&&b.activityType==='translation-practice'){
   const state=states.get(slug);assert.equal(b.answers.length,16);assert.equal(new Set(b.translationCheckIds).size,16);const score=Math.round(state.entries.filter(e=>e.result.passed).length/16*100);
   state.savedResult={score,passed:score>=80,pointsEarned:score,pointsPossible:100,answerStateVersion:state.answerStateVersion,answerAttemptId:state.answerAttemptId};return route.fulfill({json:state.savedResult});
  }
 }
 return route.fulfill({json:{ok:true}});
});
const lessonNumbers=live?[3,4,13,24,48]:Array.from({length:46},(_,i)=>i+3);
const page=await ctx.newPage();page.on('pageerror',e=>report.errors.push(e.message));
const list=()=>page.locator('.translation-list-item'),textarea=i=>list().nth(i).locator('textarea');
const open=async n=>{await page.goto(`${base}/activity.html?lesson=${n}&type=translation-practice`);await list().first().waitFor();};
try{
 for(const n of lessonNumbers){
  await page.goto(`${base}/lesson.html?lesson=${n}&page=2`);await page.locator('#translation-practice-heading').waitFor();assert.equal(await page.locator('a.primary-button[href*="type=translation-practice"]').count(),1);
  await open(n);assert.equal(await list().count(),1);assert.equal(await page.locator('[data-start-over]').count(),0);assert.equal(await page.locator('[data-greek-keyboard-trigger]').count(),0);
  await textarea(0).fill('draft '+n);await page.waitForFunction(()=>!document.querySelector('textarea').readOnly);await page.waitForTimeout(450);await page.reload();await list().first().waitFor();assert.equal(await textarea(0).inputValue(),'draft '+n);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);report.lessons.push(n);if(n%12===0)console.log(`Rendered separate Translation Exercises through Lesson ${n}`);
 }
 for(const n of [3,4,13,48]){
  await open(n);const slug=`lesson-${n}`,questions=[...privateBank[slug].questions].sort((a,b)=>Number(a.direction==='english-greek')-Number(b.direction==='english-greek'));
  for(let i=0;i<16;i++){
   const q=questions[i],answer=i===0?'wrong':q.direction==='greek-english'?q.english:q.greek;
   await textarea(i).fill(answer);
   if(i===8){assert.equal(await page.locator('.translation-direction').count(),2);await list().nth(i).locator('[data-greek-keyboard-trigger]').click();await page.locator('.greek-keyboard-popup').waitFor({state:'visible'});}
   await textarea(i).press('Enter');await list().nth(i).locator('.translation-inline-feedback strong').waitFor();assert.equal(await textarea(i).getAttribute('readonly'),'');
   if(i===0){assert.match(await list().nth(i).innerText(),/Corrected translation:/);await page.reload();await list().nth(1).waitFor();assert.equal(await textarea(0).inputValue(),'wrong');assert.equal(await textarea(0).getAttribute('readonly'),'');}
  }
  await page.getByText(/Grade: 94%/).waitFor();assert.equal(await page.locator('[data-start-over]').isEnabled(),true);
  await page.screenshot({path:`${out}/${live?'live-':''}lesson-${n}-complete.png`,fullPage:true});
  await page.reload();await page.getByText(/Grade: 94%/).waitFor();assert.equal(await list().count(),16);
  const attempt=states.get(slug).answerAttemptId;page.once('dialog',d=>d.accept());await page.locator('[data-start-over]').click();await page.waitForFunction(()=>document.querySelectorAll('.translation-list-item').length===1);assert.notEqual(states.get(slug).answerAttemptId,attempt);assert.equal(history.at(-1).entries.length,16);assert.equal(history.at(-1).savedResult.score,94);report.fullAttempts.push(n);
 }
 await page.setViewportSize({width:390,height:844});for(const n of [3,24,48]){await open(n);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);await page.screenshot({path:`${out}/${live?'live-':''}lesson-${n}-mobile.png`});report.mobile.push(n);}
 assert.deepEqual(report.errors,[]);assert.equal(report.lessons.length,lessonNumbers.length);report.status='passed';report.validation='Actual dist HTML/JS/CSS (production GETs in live mode), assembled lesson API, synthetic checkpoint/check/grade requests intercepted; no production learner writes';
}catch(error){report.status='failed';report.failure=error.message;report.url=page.url();report.body=(await page.locator('body').innerText()).slice(-4000);await page.screenshot({path:out+'/failure.png'});throw error;}
finally{fs.writeFileSync(out+`/${live?'live-':''}results.json`,JSON.stringify(report,null,2)+'\n');await browser.close();}
console.log(`Browser passed ${report.lessons.length} lessons, four complete/resume/restart attempts, and three mobile layouts.`);
