import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import pg from 'pg';
import {withLessonOneAI,publicActivities} from '../netlify/functions/_shared/lesson-1-ai.mts';
import {tokenUsage,reportRange,TRANSLATION_MODEL} from '../netlify/functions/_shared/ai-usage.mts';
import {DEFAULT_SITE_POLICY} from '../netlify/functions/_shared/site-policy.mts';
import translation from '../netlify/functions/translation-check.mts';
import reporting from '../netlify/functions/ai-usage.mts';
import bank from '../content/lesson-1-translations.json' with {type:'json'};

const original=JSON.parse(readFileSync('content/lesson-1-exercises.json')).activities;
original['lesson-quiz']={title:'Instructor quiz',questions:[{id:'authored',prompt:'Keep this edited question',choices:[{text:'A',correct:true}]}]};
const snapshot=JSON.stringify(original);
const restored=withLessonOneAI(original,true);
assert.equal(JSON.stringify(original),snapshot,'Published source is immutable');
for(const [key,value] of Object.entries(original)){
  assert.deepEqual(restored[key].questions.slice(0,value.questions.length),value.questions,'Authored questions remain in order');
  if(value.modes)assert.deepEqual(restored[key].modes,value.modes,'All existing grammar modes survive');
}
assert.deepEqual(withLessonOneAI(restored,true),restored,'No duplicate additions');
assert.equal(withLessonOneAI(original,false),original,'Pause preserves original content');
assert.equal(restored['topic-practice'].questions.length,300);
assert.equal(restored['grammar-exercises'].questions.length,16);
for(const activity of Object.values(publicActivities(restored)))for(const q of activity.questions||[])if(q.type==='translation'){
  assert.equal(q.greek,undefined);assert.equal(q.english,undefined);
}
assert.equal(tokenUsage({}),null);
assert.equal(tokenUsage({usage:{input_tokens:5,output_tokens:1,input_tokens_details:{cached_tokens:6}}}),null);
assert.equal(tokenUsage({usage:{input_tokens:-1,output_tokens:0}}),null);
assert.equal(tokenUsage({usage:{input_tokens:1000,output_tokens:100,input_tokens_details:{cached_tokens:200,cache_write_tokens:100}}}).estimatedUsd,0.0001345);
assert.equal(reportRange('2026-12-01','2026-12-31').end,'2027-01-01T00:00:00.000Z');
for(const range of [['2026-02-30','2026-03-01'],['2026-12-02','2026-12-01'],['2024-01-01','2026-12-01'],['bad','2026-12-01']])assert.throws(()=>reportRange(...range));

// Optional real PostgreSQL semantics via a temporary PGlite install. No external
// database or provider is contacted; auth and provider boundaries are simulated.
const pglitePath=process.env.AI_QA_PGLITE_MODULE;
const {PGlite}=await import(pglitePath || '@electric-sql/pglite');
const db=new PGlite();
const course='11111111-1111-4111-8111-111111111111',otherCourse='22222222-2222-4222-8222-222222222222',userId='33333333-3333-4333-8333-333333333333';
await db.exec(`CREATE TABLE translation_checks(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL,course_id uuid NOT NULL,activity_type text NOT NULL,revision text NOT NULL,answers jsonb NOT NULL,results jsonb,status text NOT NULL DEFAULT 'pending',reserved_usd numeric(12,6) NOT NULL DEFAULT 0,created_at timestamptz NOT NULL DEFAULT now(),policy_version integer NOT NULL DEFAULT 1);`);
const migration=readFileSync('db/migrations/0049_ai_translation_usage.sql','utf8');
await db.query("INSERT INTO translation_checks(user_id,course_id,activity_type,revision,answers) VALUES($1,$2,'topic-practice','historical','[]')",[userId,course]);
await db.exec(migration);await db.exec(migration);
await db.exec(readFileSync('db/migrations/0050_translation_content_cache_version.sql','utf8'));
const historical=(await db.query('SELECT * FROM translation_checks')).rows[0];assert.equal(historical.revision,'historical');assert.equal(historical.estimated_usd,null);await db.exec('DELETE FROM translation_checks');
let policy={...DEFAULT_SITE_POLICY},admin=true,providerCalls=0,mode='good';
const old={query:pg.Client.prototype.query,connect:pg.Client.prototype.connect,end:pg.Client.prototype.end,fetch:globalThis.fetch,netlify:globalThis.Netlify,database:process.env.DATABASE_URL};
process.env.DATABASE_URL='postgresql://offline.invalid/test';
globalThis.Netlify={env:{get:name=>name==='OPENAI_API_KEY'?'test-only':undefined}};
pg.Client.prototype.connect=async()=>{};pg.Client.prototype.end=async()=>{};
pg.Client.prototype.query=async function(sql,args=[]){
  if(sql.includes('FROM public.users u JOIN public.user_credentials'))return {rows:args[1]==='test-password'?[{id:userId,course_id:course,administrator:admin}]:[]};
  if(sql.startsWith('SELECT s.settings'))return {rows:[{settings:policy}]};
  if(sql.startsWith('SELECT version'))return {rows:[{version:1}]};
  if(sql.includes('pg_advisory_xact_lock'))return {rows:[]};
  return db.query(sql,args);
};
globalThis.fetch=async(url,options)=>{
  assert.equal(url,'https://api.openai.com/v1/responses');providerCalls++;
  const body=JSON.parse(options.body);assert.equal(body.model,TRANSLATION_MODEL);assert.equal(body.store,false);assert.equal(body.reasoning.effort,'none');
  assert.ok(!body.input.includes('test-password')&&!body.input.includes('qa@example.invalid'));
  if(mode==='unauthorized')return new Response('{}',{status:401,headers:{'x-request-id':'req-failed'}});
  const input=JSON.parse(body.input),results=input.exercises.map(q=>({questionId:q.questionId,meaningCorrect:true,feedback:'A useful hint.',correctedGreek:q.referenceGreek}));
  return Response.json({id:'resp-test',status:'completed',usage:{input_tokens:1000,input_tokens_details:{cached_tokens:200},output_tokens:100},output:[{content:[{type:'output_text',text:mode==='invalid'?'bad json':JSON.stringify({results})}]}]},{headers:{'x-request-id':'req-test'}});
};
const invoke=async(handler,body)=>{const r=await handler(new Request('https://offline/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}));return {status:r.status,data:await r.json()};};
const q=bank.activities['topic-practice'].find(q=>q.direction==='greek-english');
const answer={email:'qa@example.invalid',password:'test-password',lessonSlug:'lesson-1',activityType:'topic-practice',revision:bank.revision+'-rough-v2',answers:[{questionId:q.id,text:q.english}]};
const reportBody={activeRole:'administrator',accountEmail:'qa@example.invalid',password:'test-password',from:'2026-11-01',to:'2026-12-31'};
try{
  policy.translationEnabled=false;assert.equal((await invoke(translation,answer)).status,403);assert.equal(providerCalls,0);
  policy.translationEnabled=true;policy.translationMonthlyLimit=0;assert.equal((await invoke(translation,answer)).status,429);assert.equal(providerCalls,0);
  policy.translationMonthlyLimit=8;
  const result=await invoke(translation,answer);assert.equal(result.status,200,JSON.stringify(result.data));
  const cached=await invoke(translation,answer);assert.equal(cached.data.checkId,result.data.checkId);assert.equal(providerCalls,1,'Cached checks spend nothing');
  policy.translationDailyLimit=1;assert.equal((await invoke(translation,{...answer,answers:[{questionId:q.id,text:'New check over daily limit'}]})).status,429);assert.equal(providerCalls,1);policy.translationDailyLimit=100;
  let row=(await db.query('SELECT * FROM translation_checks')).rows[0];assert.equal(row.input_tokens,1000);assert.equal(row.provider_request_id,'req-test');assert.equal(Number(row.estimated_usd),0.000132);assert.equal(row.status,'complete');
  mode='invalid';const invalid=await invoke(translation,{...answer,answers:[{questionId:q.id,text:'Alternative answer'}]});assert.equal(invalid.status,503);
  row=(await db.query("SELECT * FROM translation_checks WHERE status='failed'")).rows[0];assert.equal(row.output_tokens,100,'Rejected output still records usage');
  mode='unauthorized';assert.equal((await invoke(translation,{...answer,answers:[{questionId:q.id,text:'Another answer'}]})).status,503);
  row=(await db.query("SELECT * FROM translation_checks WHERE error_code='provider-401'")).rows[0];assert.equal(row.estimated_usd,null);assert.equal(row.provider_http_status,401);
  assert.equal((await invoke(reporting,{...reportBody,activeRole:'student'})).status,403);
  assert.equal((await invoke(reporting,{...reportBody,password:'wrong'})).status,401);
  admin=false;assert.equal((await invoke(reporting,reportBody)).status,403);admin=true;
  assert.equal((await invoke(reporting,{...reportBody,from:'not-a-date'})).status,400);
  await db.exec('DELETE FROM translation_checks');
  const seed=async(c,at,cost,status='complete')=>db.query(`INSERT INTO translation_checks(user_id,course_id,activity_type,revision,answers,status,reserved_usd,created_at,estimated_usd,input_tokens,output_tokens) VALUES($1,$2,'topic-practice','test','[{},{}]',$3,0.01,$4,$5,1000,100)`,[userId,c,status,at,cost]);
  await seed(course,'2026-11-30T23:59:59Z',0.001);await seed(course,'2026-12-01T00:00:00Z',0.002);await seed(course,'2026-12-31T23:59:59Z',null,'failed');
  await seed(course,'2027-01-01T00:00:00Z',1);await seed(otherCourse,'2026-12-15T00:00:00Z',999);
  const report=await invoke(reporting,reportBody);assert.equal(report.status,200,JSON.stringify(report.data));
  assert.equal(report.data.totals.requests,3);assert.equal(Number(report.data.totals.estimated_usd),0.003);assert.equal(report.data.totals.unpriced,1);assert.equal(report.data.monthly.length,2);assert.equal(report.data.daily.length,3);
  const december=await invoke(reporting,{...reportBody,from:'2026-12-01'});assert.equal(december.data.totals.requests,2);assert.equal(december.data.monthly.length,1);assert.equal(Number(december.data.totals.estimated_usd),0.002);
  const empty=await invoke(reporting,{...reportBody,from:'2026-01-01',to:'2026-01-31'});assert.equal(empty.data.totals.requests,0);assert.deepEqual(empty.data.daily,[]);
  assert.ok(!JSON.stringify(report.data).includes('qa@example.invalid'));assert.ok(!('answers' in report.data.totals));
  console.log('Passed: immutable/idempotent content additions; private references; real SQL migration twice; usage on invalid output and provider failure; free cache reuse; pause/budget guards; administrator/course isolation; UTC day/month boundaries; unknown historical costs and empty reports. No external requests or database changes.');
}finally{
  pg.Client.prototype.query=old.query;pg.Client.prototype.connect=old.connect;pg.Client.prototype.end=old.end;globalThis.fetch=old.fetch;globalThis.Netlify=old.netlify;
  if(old.database===undefined)delete process.env.DATABASE_URL;else process.env.DATABASE_URL=old.database;
  await db.close();
}
