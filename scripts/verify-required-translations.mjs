import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import pg from 'pg';
import {PGlite} from '@electric-sql/pglite';
import {translationBank,withLessonAI,publicActivities,verifiedTranslations} from '../netlify/functions/_shared/lesson-translations.mts';
import {gradeTranslation} from '../netlify/functions/_shared/translation-rubric.mts';
import {DEFAULT_SITE_POLICY} from '../netlify/functions/_shared/site-policy.mts';
import checking from '../netlify/functions/translation-check.mts';
import progressHandler from '../netlify/functions/lesson-progress.mts';
import bank from '../content/grammar-translations.json' with {type:'json'};

assert.equal(Object.keys(bank.lessons).length,47);
for(let n=2;n<=48;n++) {
  const slug=`lesson-${n}`,current=translationBank(slug),questions=Object.values(current.activities)[0];
  assert.equal(questions.length,16,slug);
  assert.equal(new Set(questions.map(q=>q.id)).size,16);
  assert.equal(new Set(questions.map(q=>q.greek.toLowerCase().replace(/\p{P}/gu,''))).size,16);
  for(const direction of ['english-greek','greek-english'])assert.equal(questions.filter(q=>q.direction===direction).length,8);
  for(const q of questions) {
    assert.equal(q.greek,q.greek.normalize('NFC'));assert.ok(q.english && q.objective);
    assert.ok(!/[α-ωἀ-ῷ]/u.test(q.english),'No grammatical Greek analysis in the English reference');
    const reference=q.direction==='english-greek'?q.greek:q.english;
    assert.equal(gradeTranslation(q,reference,{meaningCorrect:true,correctedGreek:q.direction==='english-greek'?q.greek:'',feedback:''}).passed,true);
  }
  const original={'grammar-exercises':{title:'Instructor exercises',questions:[{id:'original',choices:[{text:'A',correct:true}]}],modes:[{type:'matching',items:['original']}]}};
  const before=JSON.stringify(original),view=withLessonAI(slug,original,true);
  assert.equal(JSON.stringify(original),before);assert.deepEqual(view['grammar-exercises'].questions[0],original['grammar-exercises'].questions[0]);
  assert.deepEqual(view['grammar-exercises'].modes,original['grammar-exercises'].modes);
  assert.deepEqual(withLessonAI(slug,view,true),view,'Overlay is idempotent');
  assert.equal(view['grammar-exercises'].required,true);assert.equal(view['grammar-exercises'].requireAllAnswers,true);
  // A pause must not remove required exercises and silently unlock the lesson.
  assert.equal(withLessonAI(slug,original,false)[n===2?'translation-practice':'grammar-exercises'].required,true);
  for(const q of Object.values(publicActivities(view)).flatMap(a=>a.questions||[]).filter(q=>q.type==='translation')) {
    assert.equal(q.greek,undefined);assert.equal(q.english,undefined);
  }
}
assert.equal(withLessonAI('lesson-4',{},true)['grammar-exercises'].questions.length,44,'Preserve Lesson 4 browser fallback questions');
assert.equal(withLessonAI('lesson-5',{},true)['grammar-exercises'].questions.length,16,'Create the missing Lesson 5 grammar activity');
assert.equal(translationBank('lesson-49'),null);
const q={id:'marks',type:'translation',direction:'english-greek',greek:'ὁ ἄνθρωπος τὸν ἵππον ἄγει.',english:'The man leads the horse.'};
const grade=answer=>gradeTranslation(q,answer,{meaningCorrect:true,feedback:'',correctedGreek:q.greek});
for(const answer of ['ὁ ανθρωπος τον ἵππον αγει.','ὁ ἀνθρώπος τόν ἵππον ἄγει.','ὁ ἄνθρωπὸς τὸν ἵππον ἄγει.']) {
  const result=grade(answer);assert.equal(result.passed,true);assert.ok(result.accentCorrections.some(c=>c.includes('→')),'Passing answer shows corrected placement');
}
for(const answer of ['ο ἄνθρωπος τὸν ἵππον ἄγει.','ὁ ἄνθρωπος τὸν ἴππον ἄγει.','ὁ ἄνθρωπος τὸν ἰππον ἄγει.','ὁ ἄνθρωπος τὸν ιπ̔πον ἄγει.','ὁ ἅνθρωπος τὸν ἵππον ἄγει.']) {
  assert.equal(grade(answer).passed,false);assert.ok(grade(answer).breathingErrors.length);
}
assert.equal(grade(q.greek.normalize('NFD')).passed,true);
const wrong=gradeTranslation(q,'τὸν ἄνθρωπον ὁ ἵππος ἀγει.',{meaningCorrect:false,feedback:'Check who leads whom.',correctedGreek:'τὸν ἄνθρωπον ὁ ἵππος ἄγει.'});
assert.equal(wrong.passed,false);assert.ok(wrong.accentCorrections.some(c=>c.includes('ἀγει → ἄγει')),'Show accent corrections even alongside a meaning error');

// Real PostgreSQL receipt filtering and scoring. The user/password and provider
// boundaries are simulated; no live provider, database, or key is used.
const db=new PGlite(),course='11111111-1111-4111-8111-111111111111',user='22222222-2222-4222-8222-222222222222',otherCourse='33333333-3333-4333-8333-333333333333',lesson='44444444-4444-4444-8444-444444444444';
await db.exec(`CREATE TABLE translation_checks(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid,course_id uuid,activity_type text,revision text,answers jsonb,results jsonb,status text DEFAULT 'pending',reserved_usd numeric,created_at timestamptz DEFAULT now(),policy_version integer);
CREATE TABLE lesson_segments(id uuid,lesson_id uuid,sort_order int);
CREATE TABLE lesson_content_blocks(segment_id uuid,content jsonb,sort_order int);
CREATE TABLE lesson_content_overrides(lesson_id uuid,content jsonb);
CREATE TABLE activity_events(user_id uuid,course_id uuid,event_type text,title text,xp_delta int,metadata jsonb,occurred_at timestamptz);
CREATE TABLE lesson_progress(user_id uuid,lesson_id uuid,status text,started_at timestamptz,completed_at timestamptz,xp_awarded int,UNIQUE(user_id,lesson_id));`);
await db.exec(fs.readFileSync('db/migrations/0049_ai_translation_usage.sql','utf8'));
await db.exec(fs.readFileSync('db/migrations/0050_translation_content_cache_version.sql','utf8'));
const authored={title:'Teacher questions',questions:[{id:'mc',choices:[{text:'A',correct:true},{text:'B',correct:false}]}],modes:[{type:'matching'}]};
await db.query('INSERT INTO lesson_content_overrides VALUES($1,$2::jsonb)',[lesson,JSON.stringify({activities:{'grammar-exercises':authored}})]);
const old={query:pg.Client.prototype.query,connect:pg.Client.prototype.connect,end:pg.Client.prototype.end,fetch:globalThis.fetch,netlify:globalThis.Netlify,env:process.env.DATABASE_URL};
let policy={...DEFAULT_SITE_POLICY,translationDailyLimit:1000,translationMonthlyLimit:1000},calls=0,activeCourse=course;
process.env.DATABASE_URL='postgresql://offline.invalid/test';globalThis.Netlify={env:{get:name=>name==='OPENAI_API_KEY'?'offline-test-only':undefined}};
pg.Client.prototype.connect=async()=>{};pg.Client.prototype.end=async()=>{};
pg.Client.prototype.query=async function(sql,args=[]) {
  if(sql.includes('FROM public.users u JOIN public.user_credentials'))return {rows:args[1]==='password'?[{id:user,course_id:activeCourse}]:[]};
  if(sql.includes('SELECT u.id AS user_id'))return {rows:[{user_id:user,course_id:activeCourse}]};
  if(sql.startsWith('SELECT s.settings'))return {rows:[{settings:policy}]};
  if(sql.startsWith('SELECT version'))return {rows:[{version:1}]};
  if(sql.includes('pg_advisory_xact_lock'))return {rows:[]};
  if(sql.includes('SELECT l.id, l.title'))return {rows:[{id:lesson,title:'Lesson 2',sort_order:2,module_sort_order:1}]};
  if(sql.includes('FROM public.user_roles'))return sql.includes('user_id = $1') ? {rows:[{}],rowCount:1} : {rows:[],rowCount:0};
  if(sql.includes('SELECT id, email::text AS email, name'))return {rows:[]};
  return db.query(sql,args);
};
globalThis.fetch=async(url,options)=>{
  assert.equal(url,'https://api.openai.com/v1/responses');calls++;
  const body=JSON.parse(options.body),input=JSON.parse(body.input);
  assert.ok(input.exercises.length<=8);assert.equal(body.reasoning.effort,'none');
  return Response.json({id:'offline',status:'completed',usage:{input_tokens:100,output_tokens:100},output:[{content:[{type:'output_text',text:JSON.stringify({results:input.exercises.map(q=>({questionId:q.questionId,meaningCorrect:true,feedback:'Correct.',correctedGreek:q.direction==='english-greek'?q.referenceGreek:''}))})}]}]});
};
const invoke=async(handler,body)=>{const r=await handler(new Request('https://offline/api',{method:'POST',body:JSON.stringify(body)}));return {status:r.status,data:await r.json()};};
try {
  const current=translationBank('lesson-3'),questions=Object.values(current.activities)[0];
  const answers=questions.map(q=>({questionId:q.id,text:q.direction==='english-greek'?q.greek:q.english}));
  const request={lessonSlug:'lesson-3',email:'qa@example.invalid',password:'password',activityType:'grammar-exercises',revision:current.revision};
  const receipts=[];
  for(const batch of [answers.slice(0,8),answers.slice(8)]) {
    const response=await invoke(checking,{...request,answers:batch});assert.equal(response.status,200);receipts.push(response.data.checkId);
  }
  assert.equal(calls,2);assert.equal((await invoke(checking,{...request,answers:answers.slice(0,8)})).status,200);assert.equal(calls,2,'Unchanged answers use the cache');
  assert.equal((await invoke(checking,{...request,lessonSlug:'lesson-4',answers:answers.slice(0,8)})).status,400);
  assert.equal((await invoke(checking,{...request,password:'wrong',answers:answers.slice(0,8)})).status,401);
  const submission={...request,action:'activity_passed',activityRevision:current.revision,translationCheckIds:receipts,answers:[{questionId:'mc',choiceText:'A'},...answers],score:0,passed:false};
  const submit=body=>invoke(progressHandler,{...submission,...body});
  assert.equal((await submit({translationCheckIds:[]})).status,400);
  assert.equal((await submit({translationCheckIds:[receipts[0]]})).status,400);
  assert.equal((await submit({translationCheckIds:[receipts[0],receipts[0]]})).status,400);
  assert.equal((await submit({activityMode:'matching',score:100,passed:true})).status,400,'Optional practice cannot bypass required translations');
  assert.equal((await submit({activityRevision:'old',score:100,passed:true})).status,400);
  assert.equal((await submit({answers:submission.answers.slice(0,-1)})).status,400);
  assert.equal((await submit({answers:submission.answers.map((a,i)=>i===1?{...a,text:a.text+' changed'}:a)})).status,400);
  activeCourse=otherCourse;assert.equal((await submit({})).status,400,'Other-course receipts cannot satisfy the gate');activeCourse=course;
  assert.equal((await invoke(progressHandler,{action:'complete_lesson',lessonSlug:'lesson-3',email:request.email})).status,403,'Quiz/completion cannot bypass the grammar requirement');
  const good=await submit({});assert.equal(good.status,200);assert.equal(good.data.score,100);assert.equal(good.data.passed,true,'Server recomputes rather than trusts client scores');
  assert.equal((await invoke(progressHandler,{action:'complete_lesson',lessonSlug:'lesson-3',email:request.email})).status,200);
  await db.exec("DELETE FROM activity_events WHERE event_type='exercise_completed'");
  assert.equal((await invoke(progressHandler,{action:'complete_lesson',lessonSlug:'lesson-3',email:request.email})).status,200,'Already completed lessons remain completed');
  const rows=(await db.query("SELECT answers,results FROM translation_checks WHERE id::text=ANY($1::text[])",[receipts])).rows;
  assert.equal(verifiedTranslations(rows,questions,answers).length,16);
  assert.throws(()=>verifiedTranslations([rows[0],rows[0]],questions,answers));
  await db.query("UPDATE translation_checks SET results=(SELECT jsonb_agg(value || '{\"passed\":false}'::jsonb) FROM jsonb_array_elements(results)) WHERE id::text=$1",[receipts[0]]);
  const failed=await submit({score:100,passed:true});assert.equal(failed.data.passed,false);assert.equal(failed.data.score,53,'Failed sentence results cannot be replaced with client passes');
  assert.ok((await db.query('SELECT sum(estimated_usd) AS cost,sum(input_tokens) AS tokens FROM translation_checks')).rows[0].cost>0,'Daily/monthly reporting receives usage for the new lessons');
} finally {
  pg.Client.prototype.query=old.query;pg.Client.prototype.connect=old.connect;pg.Client.prototype.end=old.end;globalThis.fetch=old.fetch;globalThis.Netlify=old.netlify;
  if(old.env===undefined)delete process.env.DATABASE_URL;else process.env.DATABASE_URL=old.env;await db.close();
}

// Browser batches preserve lesson IDs and never record a failed save as a pass.
const storage=new Map();let session={email:'qa@example.invalid',progress:{}};let requests=[];
const context={URLSearchParams,console:{warn(){}},window:{location:{search:'?lesson=2'},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},xenophonAuth:{readSession:()=>session,readVisiblePassword:()=> 'password',saveSession:s=>{session=s;}}},fetch:async(url,options)=>{
  const body=JSON.parse(options.body);requests.push(body);
  return {ok:true,json:async()=>({checkId:`receipt-${requests.length}`,results:body.answers.map(a=>({questionId:a.questionId,passed:true}))})};
}};
vm.createContext(context);vm.runInContext(fs.readFileSync('translation-exercises.js','utf8'),context);
const answers=Array.from({length:16},(_,i)=>({questionId:String(i),text:'answer'}));
const checked=await context.window.xenophonTranslationExercises.check('grammar-exercises','revision',answers);
assert.equal(checked.checkIds.length,2);assert.equal(checked.results.length,16);assert.equal(requests.length,2);assert.ok(requests.every(r=>r.lessonSlug==='lesson-2'&&r.answers.length===8));
const feedback={textContent:'',classList:{toggle(){}}};context.window.xenophonTranslationExercises.feedback(feedback,{passed:true,feedback:'Correct.',accentCorrections:['ἀνθρώπος → ἄνθρωπος']});assert.match(feedback.textContent,/Pass.*Correct placement: ἀνθρώπος → ἄνθρωπος/);
vm.runInContext(fs.readFileSync('lesson-progress.js','utf8'),context);
context.fetch=async()=>({ok:false,json:async()=>({error:'Offline'})});
assert.equal(await context.window.xenophonLessonProgress.recordActivityResult({lessonSlug:'lesson-2',activityType:'grammar-exercises',activityRevision:'revision',translationCheckIds:['receipt'],score:100,passed:true}),null);
assert.equal(storage.size,0);assert.equal(session.progress.completedExercises,undefined);
console.log('Passed: 47 balanced sixteen-sentence sets; preserved questions/modes; private references; accent placement and rough breathing; real SQL receipts, server scoring and completion gates; bounded browser batches; failed-save protection. No external requests or database changes.');
