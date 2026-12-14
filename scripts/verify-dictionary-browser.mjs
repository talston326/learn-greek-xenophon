import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require('/Users/tomalston/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fixture=JSON.parse(fs.readFileSync(process.env.DICTIONARY_API_FIXTURE||'/tmp/dictionary-api-fixture.json','utf8'));
const out=process.env.DICTIONARY_BROWSER_OUT||'/tmp/dictionary-browser';fs.mkdirSync(out,{recursive:true});
const base=process.env.DICTIONARY_BROWSER_BASE||'http://127.0.0.1:8793';
const live=base.startsWith('https:');
const report={base,mode:live?'live public GETs; ancillary APIs intercepted':'assembled dist; database-verified API fixture',entries:0,errors:[],externalWrites:0};
const browser=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
const context=await browser.newContext({viewport:{width:1440,height:1000}});
await context.addInitScript(()=>localStorage.setItem('learn-greek-session',JSON.stringify({email:'dictionary-review@example.invalid',name:'Dictionary Review',roles:['student'],activeRole:'student',progress:{currentLessonId:'lesson-1'}})));
if(!live)await context.route(base+'/**',async route=>{
  const url=new URL(route.request().url());const name=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);
  const file=path.resolve('dist','.'+name);if(!file.startsWith(path.resolve('dist')+path.sep))return route.abort();
  try{const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.json':'application/json'};await route.fulfill({body:fs.readFileSync(file),contentType:mime[path.extname(file)]||'application/octet-stream'});}catch{await route.fulfill({status:404,body:'Missing assembled file'});}
});
let failNext=false;
await context.route('**/api/**',async route=>{
  const request=route.request(),url=new URL(request.url());
  if(request.method()!=='GET'){report.externalWrites++;return route.fulfill({status:405,body:'No writes in dictionary verification'});}
  if(url.pathname==='/api/dictionary'){
    if(failNext&&url.searchParams.has('entry')){failNext=false;return route.fulfill({status:503,body:'Simulated transient failure'});}
    if(live)return route.continue();
    if(!url.searchParams.has('entry'))return route.fulfill({json:fixture.list});
    const key=url.searchParams.get('entry').normalize('NFC');const entry=fixture.entries[key];return route.fulfill({status:entry?200:404,json:entry?{ok:true,entry}:{error:'Not found'}});
  }
  await route.fulfill({json:url.pathname==='/api/site-settings'?{settings:{lessonAccess:'open',translationEnabled:true}}:{ok:true,courses:[],lessons:[]}});
});
const page=await context.newPage();page.on('pageerror',error=>report.errors.push(error.message));
async function open(key){
  key=key.normalize('NFC').toLocaleLowerCase('el-GR');
  await page.evaluate(key=>{const url=new URL(location.href);url.searchParams.set('entry',key);history.replaceState({},'',url);window.dispatchEvent(new PopStateEvent('popstate'));},key);
  await page.locator('[data-dictionary-detail] h2').filter({hasText:fixture.entries[key].lemma}).waitFor();
  assert.equal(await page.locator('[data-dictionary-detail] h2').textContent(),fixture.entries[key].lemma);
  assert.equal(await page.locator('.dictionary-example').count(),0,key+' has no course examples');
  assert.equal(await page.getByRole('heading',{name:'Examples from the course',exact:true}).count(),0,key+' course-example heading removed');
  assert.equal(await page.locator('.dictionary-principal-parts tbody tr').count(),fixture.entries[key].partOfSpeech==='verb'?6:0,key);
}
try{
  await page.goto(base+'/greek-english-vocabulary.html');await page.locator('[data-dictionary-status]').filter({hasText:'713 entries'}).waitFor();
  assert.equal(await page.locator('.dictionary-table thead th').count(),4);
  await page.locator('[data-dictionary-search]').fill('αναφε');await page.locator('[data-dictionary-status]').filter({hasText:/^1 entry$/}).waitFor();
  await page.locator('[data-entry-key="ἀναφέρω"]').click();await page.locator('.dictionary-principal-parts').waitFor();
  assert.match(await page.locator('[data-dictionary-detail]').innerText(),/ἀνοίσω/);
  assert.match(await page.locator('[data-dictionary-detail]').innerText(),/φέρω/);
  assert.equal(await page.locator('[data-dictionary-detail] h2').evaluate(el=>el===document.activeElement),true);
  await page.locator('[data-dictionary-back]').click();assert.equal(await page.locator('[data-dictionary-search]').inputValue(),'αναφε');
  await page.goBack();await page.locator('.dictionary-principal-parts').waitFor();await page.goForward();await page.locator('.dictionary-table-wrap').waitFor();
  await page.locator('[data-dictionary-search]').fill('');
  await page.getByRole('button',{name:'Next',exact:true}).click();assert.match(await page.locator('.dictionary-pagination').innerText(),/Page 2 of/);
  await page.locator('.dictionary-table [data-entry-key]').first().click();await page.locator('[data-dictionary-detail] h2').waitFor();await page.locator('[data-dictionary-back]').click();assert.match(await page.locator('.dictionary-pagination').innerText(),/Page 2 of/);
  const keys=live?['ἄγει','ἀναφέρω','πόλις','καλός','οἶδα','τις','τίς','ὑλακτεῖ','χρή','Ἐρχία','Γρύλλος','βλέπω','βλέπει']:Object.keys(fixture.entries);
  for(const key of keys){await open(key);report.entries++;if(report.entries%100===0)console.log('Rendered dictionary entries:',report.entries);}
  await page.goto(base+'/english-greek-vocabulary.html?search=report');await page.locator('[data-entry-key="ἀναφέρω"]').first().waitFor();await page.locator('[data-entry-key="ἀναφέρω"]').first().click();await page.locator('.dictionary-principal-parts').waitFor();
  await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:out+'/verb-mobile.png',fullPage:true});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,'mobile verb overflow');
  await open('πόλις');await page.screenshot({path:out+'/noun-mobile.png',fullPage:true});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,'mobile noun overflow');
  await page.setViewportSize({width:320,height:740});await open('ἀναφέρω');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,'320px overflow');
  await page.setViewportSize({width:1440,height:1000});await open('ἀναφέρω');await page.screenshot({path:out+'/verb-desktop.png',fullPage:true});
  await page.goto(base+'/greek-english-vocabulary.html?entry=missing');await page.getByRole('alert').waitFor();await page.locator('[data-dictionary-back]').click();await page.locator('.dictionary-table-wrap').waitFor();
  failNext=true;await openFailure('ἀναφέρω');await page.getByRole('button',{name:'Try again'}).click();await page.locator('.dictionary-principal-parts').waitFor();
  await page.keyboard.press('Escape');await page.locator('.dictionary-table-wrap').waitFor();
  assert.deepEqual(report.errors,[]);assert.equal(report.externalWrites,0);report.status='passed';
}catch(error){report.status='failed';report.failure=String(error);report.url=page.url();await page.screenshot({path:out+'/failure.png',fullPage:true});throw error;}
finally{fs.writeFileSync(out+'/results.json',JSON.stringify(report,null,2)+'\n');await browser.close();}
async function openFailure(key){await page.evaluate(key=>{const url=new URL(location.href);url.searchParams.set('entry',key);history.replaceState({},'',url);window.dispatchEvent(new PopStateEvent('popstate'));},key);await page.getByRole('alert').waitFor();}
console.log('Dictionary browser checks passed:',report.entries,'entries; both directions, search/back/history, retry and mobile layouts.');
