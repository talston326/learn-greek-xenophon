// Read-only assembled-course verification. Credentials stay in process memory.
import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash}from 'node:crypto';import dotenv from 'dotenv';import {isDeepStrictEqual}from 'node:util';
const out='docs/reports/translation-exercises-rollout-2026-12-10';
const env=dotenv.parse(fs.readFileSync('/Users/tomalston/Code/MyWebApps/Learn Greek with Xenophon/.env'));
const url=new URL(env.DATABASE_URL);assert.equal(url.hostname,'ep-crimson-cloud-am8xg5xt.c-5.us-east-1.aws.neon.tech');
url.hostname='ep-red-fire-amb0p8ot.c-5.us-east-1.aws.neon.tech';url.searchParams.set('sslmode','verify-full');url.searchParams.set('options','-c default_transaction_read_only=on');
process.env.DATABASE_URL=url.href;delete process.env.NETLIFY_DATABASE_URL;
const {default:handler}=await import('../netlify/functions/lesson-content.mts');
const {publicActivities,withLessonAI}=await import('../netlify/functions/_shared/lesson-translations.mts');
const old=JSON.parse(fs.readFileSync('docs/reports/classical-attic-corrections-2026-12-10/release/production/branch-public-content.json'));
const fixture={},report={status:'running',branch:'br-jolly-base-amr3pw6r',readOnlyEnforced:true,migrationsRequired:false,lessons:[],privateQuestions:0};
try{for(let n=1;n<=48;n++){
 const slug=`lesson-${n}`,r=await handler(new Request('http://localhost/api/lesson-content?slug='+slug));assert.equal(r.status,200);const body=await r.json();assert.equal(body.source,'canonical_database');fixture[slug]=body.content;
 const expected=structuredClone(old[slug]);if(n>2){expected.activities=publicActivities(withLessonAI(slug,expected.activities,true));for(const kind of ['grammar-exercises','translation-practice'])expected.activities[kind].threshold??=80;}
 const comparable=structuredClone(body.content);if(n>2){const a=comparable.activities['grammar-exercises'],b=expected.activities['grammar-exercises'];if(a.instructions!=null)a.instructions=String(a.instructions);if(b.instructions!=null)b.instructions=String(b.instructions);}
 assert.ok(isDeepStrictEqual(comparable,expected),slug+': no unrelated assembled content changes');
 if(n>=2){const activities=body.content.activities,list=activities['translation-practice'];assert.equal(list.questions.length,16);assert.equal(list.expandingList,true);assert.equal(list.threshold,80);assert.equal(activities['grammar-exercises'].questions.filter(q=>q.type==='translation').length,0);assert.ok(list.questions.slice(0,8).every(q=>q.direction==='greek-english'));assert.ok(list.questions.slice(8).every(q=>q.direction==='english-greek'));}
 for(const a of Object.values(body.content.activities))for(const q of a.questions||[])if(q.type==='translation'){assert.ok(!('greek'in q)&&!('english'in q));report.privateQuestions++;}
 report.lessons.push({lesson:n,status:'passed'});if(n%12===0)console.log(`Actual isolated-branch API checked through Lesson ${n}`);
}
const baseline=JSON.parse(fs.readFileSync(out+'/baseline.json'));for(const[file,hash]of Object.entries(baseline.files))assert.equal(createHash('sha256').update(fs.readFileSync(file)).digest('hex'),hash,file+': preserved');
assert.equal(report.privateQuestions,812);report.status='passed';fs.writeFileSync(out+'/preview-content.json',JSON.stringify(fixture));
}finally{fs.writeFileSync(out+'/api-results.json',JSON.stringify(report,null,2)+'\n');}
console.log('All 48 assembled responses verified; Lessons 1–2 unchanged; private references remain hidden; protected source hashes unchanged.');
