import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require('/Users/tomalston/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const sandbox={window:{}};vm.runInNewContext(fs.readFileSync('lesson-data.js','utf8'),sandbox);
const lessons=sandbox.window.xenophonLessonData.lessons;
const vocab=JSON.parse(fs.readFileSync('content/vocabulary/reconciled.json'));
const fixture=JSON.parse(fs.readFileSync(process.env.DICTIONARY_API_FIXTURE||'/tmp/dictionary-api-fixture.json'));
const base=process.env.DICTIONARY_BROWSER_BASE||'http://127.0.0.1:8793';
const live=base.startsWith('https:');
const out=process.env.DICTIONARY_BROWSER_OUT||'/tmp/lesson-dictionary-links';fs.mkdirSync(out,{recursive:true});
const report={base,mode:live?'live static assets, dictionary and lesson GETs':'assembled site and API fixtures',lessons:0,citations:0,errors:[],interceptedLearnerRequests:0,externalWrites:0};
const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
const context=await browser.newContext({viewport:{width:1440,height:1000}});
await context.addInitScript(()=>localStorage.setItem('learn-greek-session',JSON.stringify({email:'dictionary-navigation@example.invalid',name:'Navigation QA',roles:['professor'],activeRole:'professor',progress:{currentLessonId:'lesson-48'}})));
if(!live)await context.route(base+'/**',async route=>{
  const url=new URL(route.request().url());let name=decodeURIComponent(url.pathname);if(!path.extname(name))name+='.html';
  const file=path.resolve('dist','.'+name);if(!file.startsWith(path.resolve('dist')+path.sep))return route.abort();
  try{const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.json':'application/json'};await route.fulfill({body:fs.readFileSync(file),contentType:mime[path.extname(file)]||'application/octet-stream'});}catch{await route.fulfill({status:404,body:'Missing assembled file'});}
});
let failNext=false;
await context.route('**/api/**',async route=>{
  const r=route.request(),u=new URL(r.url());
  if(r.method()!=='GET'){report.interceptedLearnerRequests++;return route.fulfill({json:{ok:true}});}
  if(u.pathname==='/api/dictionary'){
    if(failNext&&u.searchParams.has('entry')){failNext=false;return route.fulfill({status:503,body:'Synthetic failure'});}
    if(live)return route.continue();
    const key=u.searchParams.get('entry');const entry=fixture.entries[key];
    return route.fulfill({status:!key||entry?200:404,json:key?(entry?{ok:true,entry}:{error:'Not found'}):fixture.list});
  }
  if(u.pathname==='/api/lesson-content')return live?route.continue():route.fulfill({json:{content:lessons[u.searchParams.get('slug')]}});
  return route.fulfill({json:u.pathname==='/api/site-settings'?{settings:{lessonAccess:'open',translationEnabled:true}}:{ok:true,lessons:[],courses:[]}});
});
const page=await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));
const linkSelector='[data-dictionary-vocabulary-link]';
async function lesson(n){await page.goto(`${base}/lesson.html?lesson=${n}&page=1`);await page.locator(linkSelector).first().waitFor();await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.querySelectorAll('.lesson-hero img')].map(img=>img.decode().catch(()=>{})));});}
async function checkTypography(){
  const sizes=await page.locator(linkSelector).first().evaluate(a=>{
    const span=document.createElement('span');span.className='greek-text';span.lang='grc';span.textContent=a.textContent;a.after(span);
    const old=getComputedStyle(span),now=getComputedStyle(a);const result={old:old.fontSize,current:now.fontSize,weight:now.fontWeight,oldWeight:old.fontWeight};span.remove();return result;
  });assert.equal(sizes.current,sizes.old);assert.equal(sizes.weight,sizes.oldWeight);return sizes;
}
async function roundTrip(width,back=false){
  await page.setViewportSize({width,height:width<500?844:1000});await lesson(1);
  const a=page.locator(linkSelector).filter({hasText:'ὑλακτέω'});await a.scrollIntoViewIfNeeded();
  const top=await a.locator('..').locator('..').evaluate(row=>row.getBoundingClientRect().top);
  const sizes=await checkTypography();await a.click();await page.locator('[data-dictionary-detail] h2').waitFor();
  assert.equal(new URL(page.url()).searchParams.get('entry'),'ὑλακτεῖ');
  await page.getByRole('link',{name:'← Return to Lesson 1',exact:true}).waitFor();
  assert.equal(await page.locator('.dictionary-example').count(),0);
  if(back)await page.goBack();else await page.getByRole('link',{name:'← Return to Lesson 1',exact:true}).click();
  await page.waitForFunction(()=>document.activeElement?.matches('[data-dictionary-vocabulary-link]'));
  const restored=await a.locator('..').locator('..').evaluate(row=>row.getBoundingClientRect().top);
  assert.ok(Math.abs(restored-top)<3,`Return position at ${width}: ${top} -> ${restored}`);
  assert.equal(await a.evaluate(el=>el===document.activeElement),true);
  await page.screenshot({path:`${out}/lesson-return-${width}${back?'-back':''}.png`,fullPage:false});
  report[`return${width}${back?'BrowserBack':''}`]={positionDifference:restored-top,...sizes};
}
try{
  for(let n=1;n<=48;n++){
    await lesson(n);
    const rendered=await page.locator(linkSelector).evaluateAll(nodes=>nodes.map(a=>({text:a.textContent,entry:new URL(a.href).searchParams.get('entry'),returnTo:new URL(a.href).searchParams.get('returnTo')})));
    const expected=vocab[String(n)].flatMap(group=>group.items);
    assert.equal(rendered.length,expected.length,`Lesson ${n} citation count`);
    for(let i=0;i<rendered.length;i++){
      const r=rendered[i],item=expected[i];assert.equal(r.text,item.dictionaryForm||item.lemma||item.greek,'unchanged citation');
      assert.ok(fixture.entries[r.entry],`${item.lemma} opens a full dictionary entry`);
      const ret=new URL(r.returnTo,base);assert.equal(ret.searchParams.get('lesson'),String(n));assert.equal(ret.searchParams.get('page'),'1');assert.match(ret.hash,/^#dictionary-vocabulary-\d+-\d+$/);
      if(['ἄγω','ὑλακτέω','ἕπομαι','χαίρω','μετά','ψιλός','φῶς','σκευοφόρον','τις','τίς'].includes(item.lemma)){
        const aliases={'ὑλακτέω':'ὑλακτεῖ','ἕπομαι':'ἕπεται','χαίρω':'χαίρει','μετά':'μετά + genitive','ψιλός':'ψιλοί','φῶς':'τὸ μὲν φῶς','σκευοφόρον':'σκευοφόρα'};
        assert.equal(r.entry,aliases[item.lemma]||item.lemma,'canonical/alias identity');
      }
    }
    await checkTypography();report.lessons++;report.citations+=rendered.length;
    if(n%12===0)console.log('Checked lesson citations:',n,report.citations);
  }
  await roundTrip(1440);await roundTrip(1440,true);await roundTrip(390);await roundTrip(320);
  // Return context survives dictionary search, history, related entry selection, reload and errors.
  await lesson(1);await page.locator(linkSelector).first().click();await page.locator('[data-dictionary-detail] h2').waitFor();
  const returnTo=new URL(page.url()).searchParams.get('returnTo');
  await page.reload();await page.getByRole('link',{name:'← Return to Lesson 1',exact:true}).waitFor();
  const related=page.locator('[data-dictionary-detail] [data-entry-key]');
  if(await related.count()){await related.first().click();await page.locator('[data-dictionary-detail] h2').waitFor();assert.equal(new URL(page.url()).searchParams.get('returnTo'),returnTo);}
  await page.locator('[data-dictionary-back]').click();await page.getByRole('link',{name:'← Return to Lesson 1',exact:true}).waitFor();
  await page.locator('[data-dictionary-search]').fill('αναφε');await page.locator('[data-entry-key="ἀναφέρω"]').click();await page.locator('.dictionary-principal-parts').waitFor();assert.equal(new URL(page.url()).searchParams.get('returnTo'),returnTo);
  failNext=true;await page.goto(`${base}/english-greek-vocabulary.html?entry=ἀναφέρω&returnTo=${encodeURIComponent(returnTo)}`);await page.getByRole('alert').waitFor();await page.getByRole('link',{name:'← Return to Lesson 1',exact:true}).waitFor();
  await page.getByRole('button',{name:'Try again'}).click();await page.locator('.dictionary-principal-parts').waitFor();
  await page.screenshot({path:out+'/dictionary-mobile.png',fullPage:false});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,'mobile dictionary overflow');
  for(const invalid of ['https://example.org/lesson.html?lesson=1','javascript:alert(1)','/profile.html']){
    await page.goto(`${base}/greek-english-vocabulary.html?entry=ἄγω&returnTo=${encodeURIComponent(invalid)}`);await page.locator('[data-dictionary-detail] h2').waitFor();assert.equal(await page.locator('[data-dictionary-return-lesson]').count(),0,'invalid return ignored');
  }
  await page.evaluate(()=>sessionStorage.clear());await page.goto(`${base}${returnTo}`);await page.waitForFunction(()=>document.activeElement?.matches('[data-dictionary-vocabulary-link]'));assert.ok(await page.locator(linkSelector).first().isVisible());
  assert.deepEqual(report.errors,[]);report.status='passed';
}catch(e){report.status='failed';report.failure=String(e);report.url=page.url();await page.screenshot({path:out+'/failure.png',fullPage:true});throw e;}
finally{fs.writeFileSync(out+'/results.json',JSON.stringify(report,null,2)+'\n');await browser.close();}
console.log('Lesson dictionary navigation passed:',report.lessons,'lessons,',report.citations,'citations.');
