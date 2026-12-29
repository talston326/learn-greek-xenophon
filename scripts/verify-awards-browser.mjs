import {summarizeAwards} from "../netlify/functions/_shared/awards.mts";
import inventory from "../achievement-catalog.js";
import fs from "node:fs";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright");
const base = process.env.AWARD_BASE || "http://127.0.0.1:8787";
const lessons = JSON.parse(fs.readFileSync("docs/reports/translation-exercises-rollout-2026-12-10/preview-content.json"));
let state = {earnedAtBySlug:{},practiceSessions:64,unitSections:7,vocabularyMastered:132,readingsSubmitted:17,
  completedLessons:Array.from({length:23},(_,i)=>"lesson-"+(i+1)),fullTranslation:true,moduleOneExamPassed:true};
const session = ()=>({email:"awards-test@example.invalid",roles:["student"],name:"Awards Test",activeRole:"student",
  progress:{currentLessonId:"lesson-24",passedQuizRevisions:{"lesson-12":["lesson-12-final-v1","module-1-exam-v1"]},
    completedLessons:state.completedLessons,metrics:state}});
const errors=[], rounds=new Set(), receipts=new Map();
const browser = await chromium.launch({headless:true,channel:"chrome"});
try {
  const page = await browser.newPage({viewport:{width:1440,height:1000}});
  page.setDefaultTimeout(6000);
  page.on("pageerror",e=>{console.log(e.message);errors.push(e.message)});
  await page.addInitScript(user=>{if(!localStorage.getItem("learn-greek-session"))localStorage.setItem("learn-greek-session",JSON.stringify(user));},session());
  await page.route("**/*",async route=>{
    const request=route.request(), url=new URL(request.url()), path=url.pathname;
    if(url.origin!==base) return route.abort();
    if (path.startsWith("/api/")) {
      const body=request.postDataJSON() || {};
      const send=json=>route.fulfill({json});
      if (path==="/api/awards") {
        for (const r of body.receipts) receipts.set(r.id,r);
        return send(state);
      }
      if (path==="/api/lesson-content") return send({content:lessons[url.searchParams.get("slug")],source:"canonical_database"});
      if (path==="/api/lesson-progress") {
        if(body.practiceRound && body.practiceRound!=="incomplete" && !rounds.has(body.practiceRound)) {
          rounds.add(body.practiceRound);state.practiceSessions++;
        }
        return send({ok:true,user:session(),score:75,passed:false});
      }
      if (path==="/api/site-settings") return send({settings:{lessonAccess:"open",translationEnabled:true}});
      return send({lessons:[]});
    }
    if (request.method()!=="GET") return route.abort();
    if (base.startsWith("https:")) return route.continue();
    if (!fs.existsSync("dist"+path)) return route.abort();
    return route.fulfill({path:"dist"+path});
  });
  const open=async path=>{await page.goto(base+"/"+path,{waitUntil:"domcontentloaded"});await page.waitForTimeout(290)};
  const snap=async name=>{
    await page.locator("#awards").screenshot({path:"/private/tmp/xeno-"+name+".png"});
    assert(await page.locator("#awards").evaluate(n=>n.scrollWidth<=n.clientWidth+1));
  };
  if (process.argv.includes("--inventory")) {
    await open("flashcards.html");
    const sets=await page.locator("[data-flashcards-index] a").evaluateAll(links=>links.map(a=>a.href));
    const counts=[4];
    for(let n=1;n<=48;n++) {
      await page.goto(base+"/lesson.html?lesson="+n+"&page=2",{waitUntil:"domcontentloaded"});
      await page.waitForSelector("[data-lesson-topic]");
      const links=await page.locator("a[href*='activity.html']").evaluateAll(links=>links.map(a=>a.href));
      const lesson=lessons["lesson-"+n];
      const types = new Set([...sets,...links].flatMap(href=>{
        const query=new URL(href).searchParams;
        if (Number(query.get("lesson"))!==n || ["lesson-quiz","module-exam"].includes(query.get("type"))) return [];
        if (query.get("type")==="grammar-exercises" && !lesson.activities["grammar-exercises"]?.questions?.length) return [];
        return [query.get("type")+":"+(query.get("topic")||"")];
      }));
      counts.push(types.size + (lesson.activities["grammar-exercises"]?.modes?.length || 0) + (n===12?1:0));
      const expected = inventory.mockDrachmas(["lesson-"+n]);
      assert.equal(counts[n],expected,"Practice sets in Lesson "+n);
    }
    console.log(counts.join(","),counts.reduce((a,b)=>a+b));
  }
  await open("index.html#awards");
  assert.equal(await page.locator(".aw-tile").count(),5);
  assert.match(await page.locator(".aw-total").textContent(),/64 drachmas/);
  assert.equal(await page.locator("[data-level-card]").count(),0);
  await snap("awards");
  await page.click("[data-tab=all]");
  assert.equal(await page.locator(".aw-tile").count(),10);
  for(let i=0;i<10;i++) {
    await page.click('[data-medal="'+i+'"]');
    await page.waitForFunction(()=>document.querySelector(".aw-detail img")?.naturalWidth>0);
    await page.keyboard.press("Escape");
  }
  await page.click("[data-rules]");await page.click(".aw-close");
  await page.setViewportSize({width:390,height:840});
  await snap("mobile");
  state.completedLessons=Array.from({length:48},(_,i)=>"lesson-"+(i+1));
  await open("index.html?final=1#awards");
  assert.equal(await page.locator("#award-title").textContent(),"Student of Socrates");
  await page.keyboard.press("Escape");
  await snap("gold");
  await page.setViewportSize({width:1280,height:900});
  await open("activity.html?lesson=2&type=vocab-flashcards");
  await page.waitForSelector("[data-flashcard-flip]");
  await page.evaluate(()=>{for(let i=0;i<100 && document.querySelector("[data-flashcard-flip]");i++){
    if (!document.querySelector("[data-flashcard-known]")) document.querySelector("[data-flashcard-flip]").click();
    if(document.querySelector("[data-flashcard-known]").disabled) break;
    document.querySelector("[data-flashcard-known]").click();
  }});
  await page.waitForSelector(".award-toast");
  assert.equal(rounds.size,1);
  await open("activity.html?lesson=2&type=grammar-exercises");
  const submit=async()=>{await page.evaluate(()=>{
    for(const radio of document.querySelectorAll('input[type=radio]'))radio.checked=true;
    document.querySelector("[data-quiz-form]").requestSubmit();
  });await page.waitForTimeout(300)};
  await submit();await submit();
  assert.equal(rounds.size,2);
  await open("activity.html?lesson=12&type=module-review-practice");
  await submit();assert.equal([...receipts.values()].filter(r=>r.kind==="refresher").length,1);
  await open("lesson-introduction.html#letters-practice");
  await page.waitForSelector("[data-unit0-submit]");
  await page.click("[data-unit0-submit]");
  await page.evaluate(()=>{
    document.querySelectorAll("[data-unit0-question]").forEach(q=>{
      q.querySelector("[data-unit0-choice]")?.click();
      if(q.querySelector("input"))q.querySelector("input").value="α";
    });
    document.querySelector("[data-unit0-submit]").click();document.querySelector("[data-unit0-submit]").click();
  });
  await page.waitForTimeout(400);
  assert.equal([...receipts.values()].filter(r=>r.kind==="unit" && r.section==="letters-practice").length,1);
  await open("principal-parts-practice.html");
  await page.evaluate(()=>{for(let i=0;i<5;i++) {
    const form=document.querySelector(".principal-parts-practice-card form");
    form.querySelectorAll('input[type=radio]').forEach(r=>r.checked=true);
    form.dispatchEvent(new Event("submit",{cancelable:true}));
    form.querySelector('button[type=button]')?.click();
  }});
  await page.waitForTimeout(500);
  assert([...receipts.values()].some(r=>r.kind==="principal"));
  assert([...receipts.values()].some(r=>r.kind==="words"));
  // A mock graduate has no exam receipt. Check the student and professor
  // views independently, including the next goal for a partial course.
  for (const [n,width,count,next] of [[12,1280,5,"Courage"],[24,390,7,"Self-Control"],[48,1280,10,"Student of Socrates"]]) {
    state=summarizeAwards([],[],[],Array.from({length:n+1},(_,i)=>({
      slug:i?"lesson-"+i:"intro-1",at:new Date(Date.UTC(2026,8,i+1)).toISOString()
    })),true,{vocabularyMastered:n*10,readingsCompleted:n});
    await page.setViewportSize({width,height:900});
    const user=session();
    user.email="mock-"+n+"@example.invalid";
    user.progress.passedQuizRevisions={};
    await page.evaluate(user=>localStorage.setItem("learn-greek-session",JSON.stringify(user)),user);
    await open("index.html?mock="+n+"#awards");
    const check=async()=>{
      assert.equal(await page.locator(".aw-tile").count(),count);
      assert.equal(await page.locator(".aw-hero h3").textContent().then(t=>t.trim().startsWith(next)),true);
      assert(await page.locator("#awards").evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    };
    await check();
    await page.evaluate(awardMetrics=>{
      const mock=buildStudentPreviewSession({email:"codex.student@example.edu",name:"Preview",awardMetrics});
      window.xenophonAwards.connect(mock);
    },state);
    await check();
    if(n===48) await snap("mock-graduate");
  }
  assert.deepEqual(errors,[]);
  console.log("Verified dashboard, mobile, medals, flashcards, grammar, refresher, Unit 0 and Principal Parts. All API calls intercepted.");
} finally {await browser.close()}
