import fs from 'node:fs';import assert from 'node:assert/strict';import {isDeepStrictEqual}from 'node:util';import {createHash}from 'node:crypto';
const before=process.argv.includes('--before'),out='docs/reports/translation-exercises-rollout-2026-12-10',base='https://learn-greek-xenophon.netlify.app';
const expected=JSON.parse(fs.readFileSync(before?'docs/reports/classical-attic-corrections-2026-12-10/release/production/branch-public-content.json':out+'/preview-content.json'));
const report={status:'running',phase:before?'before-release-drift-check':'after-release-verification',timestamp:new Date().toISOString(),base,lessons:[],assets:[],privatePaths:[],productionWrites:0};
const get=path=>fetch(base+path+(path.includes('?')?'&':'?')+'translationRollout='+Date.now(),{headers:{'Cache-Control':'no-cache'}});
try{
 for(let offset=1;offset<=48;offset+=4){await Promise.all(Array.from({length:Math.min(4,49-offset)},(_,i)=>offset+i).map(async n=>{const slug=`lesson-${n}`,r=await get('/api/lesson-content?slug='+slug);assert.equal(r.status,200,slug);const body=await r.json();assert.equal(body.source,'canonical_database');assert.ok(isDeepStrictEqual(body.content,expected[slug]),slug+': live content differs from checked source');report.lessons.push(n);}));if((offset+3)%12===0)console.log(`Live ${before?'drift check':'verification'} through Lesson ${offset+3}`);}
 if(!before){
  const sha=b=>createHash('sha256').update(b).digest('hex');for(const file of ['activity.js','lesson.js','lesson-progress.js','translation-practice.js','translation-exercises.js','styles.css']){const r=await get('/'+file);assert.equal(r.status,200);assert.equal(sha(Buffer.from(await r.arrayBuffer())),sha(fs.readFileSync('dist/'+file)));report.assets.push(file);}
  for(const path of ['/content/grammar-translations.json','/content/lesson-1-translations.json','/netlify/functions/_shared/translation-practice-policy.mts','/docs/reports/translation-exercises-rollout-2026-12-10/preview-content.json']){assert.equal((await get(path)).status,404);report.privatePaths.push(path);}
 }
 report.lessons.sort((a,b)=>a-b);assert.equal(report.lessons.length,48);report.status='passed';
}catch(e){report.status='failed';report.error=e.message;throw e;}finally{fs.writeFileSync(out+`/${before?'production-drift':'live-verification'}.json`,JSON.stringify(report,null,2)+'\n');}
console.log(`All 48 live lesson responses ${before?'unchanged before release':'match the validated release'}.`);
