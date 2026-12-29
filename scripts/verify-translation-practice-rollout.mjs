import assert from 'node:assert/strict';import fs from 'node:fs';import pg from 'pg';import {randomUUID} from 'node:crypto';import {PGlite} from '@electric-sql/pglite';
import {translationBank,verifiedTranslations} from '../netlify/functions/_shared/lesson-translations.mts';
import {translationPracticePolicy,hasLegacyTranslationCompletion} from '../netlify/functions/_shared/translation-practice-policy.mts';
import {CURRENT_LIST_GRADE,IS_LIST_GRADE} from '../netlify/functions/_shared/translation-list-state.mts';
import {buildProgress}from '../netlify/functions/_shared/course-auth.mts';
import {DEFAULT_SITE_POLICY} from '../netlify/functions/_shared/site-policy.mts';
import checking from '../netlify/functions/translation-check.mts';import state from '../netlify/functions/translation-practice-progress.mts';import progress from '../netlify/functions/lesson-progress.mts';
const db=new PGlite(),course='11111111-1111-4111-8111-111111111111',user='22222222-2222-4222-8222-222222222222',oldUser='33333333-3333-4333-8333-333333333333',lesson='44444444-4444-4444-8444-444444444444',module='55555555-5555-4555-8555-555555555555';
await db.exec(`CREATE TABLE translation_checks(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid,course_id uuid,activity_type text,revision text,answers jsonb,results jsonb,status text DEFAULT 'pending',reserved_usd numeric,created_at timestamptz DEFAULT now(),policy_version integer);
CREATE TABLE lesson_segments(id uuid,lesson_id uuid,sort_order int);CREATE TABLE lesson_content_blocks(segment_id uuid,content jsonb,sort_order int);CREATE TABLE lesson_content_overrides(lesson_id uuid,content jsonb);
CREATE TABLE modules(id uuid,course_id uuid,sort_order int);CREATE TABLE lessons(id uuid,module_id uuid,slug text,title text,sort_order int);
CREATE TABLE activity_events(user_id uuid,course_id uuid,id uuid DEFAULT gen_random_uuid(),event_type text,title text,xp_delta int,metadata jsonb,occurred_at timestamptz);
CREATE TABLE user_roles(user_id uuid,role_id text);
CREATE TABLE flashcard_reviews(user_id uuid,course_id uuid,vocabulary_item_id uuid,last_reviewed_at timestamptz,confidence_level int);
CREATE TABLE vocabulary_items(id uuid,lemma text);
CREATE TABLE user_reading_translations(lesson_slug text,user_id uuid,submitted_at timestamptz);
CREATE TABLE lesson_progress(user_id uuid,lesson_id uuid,status text,started_at timestamptz,completed_at timestamptz,xp_awarded int,UNIQUE(user_id,lesson_id));`);
await db.exec(fs.readFileSync('db/migrations/0049_ai_translation_usage.sql','utf8'));
await db.exec(fs.readFileSync('db/migrations/0050_translation_content_cache_version.sql','utf8'));
await db.query('INSERT INTO modules VALUES($1,$2,1)',[module,course]);

const original={query:pg.Client.prototype.query,connect:pg.Client.prototype.connect,end:pg.Client.prototype.end,fetch:globalThis.fetch,netlify:globalThis.Netlify,env:process.env.DATABASE_URL};
let activeCourse=course,activeUser=user,key=true,calls=0,policy={...DEFAULT_SITE_POLICY,translationDailyLimit:1000,translationMonthlyLimit:1000};
process.env.DATABASE_URL='postgresql://offline.invalid/test';globalThis.Netlify={env:{get:name=>name==='OPENAI_API_KEY'&&key?'test-only':undefined}};
pg.Client.prototype.connect=async()=>{};pg.Client.prototype.end=async()=>{};
pg.Client.prototype.query=async function(sql,args=[]){
 if(sql.includes('FROM public.users u JOIN public.user_credentials'))return {rows:args[1]==='password'?[{id:activeUser,course_id:activeCourse}]:[]};
 if(sql.includes('SELECT u.id AS user_id'))return {rows:[{user_id:activeUser,course_id:activeCourse}]};
 if(sql.startsWith('SELECT s.settings'))return {rows:[{settings:policy}]};if(sql.startsWith('SELECT version'))return {rows:[{version:1}]};
 if(sql.includes('pg_advisory_xact_lock'))return {rows:[]};if(sql.includes('FROM public.user_roles'))return {rows:[],rowCount:0};if(sql.includes('SELECT id, email::text AS email, name'))return {rows:[]};
 if(sql.includes('JOIN public.lesson_content_overrides o ON o.lesson_id'))return {rows:[{}],rowCount:1};
 return db.query(sql,args);
};

globalThis.fetch=async(url,options)=>{assert.equal(url,'https://api.openai.com/v1/responses');calls++;const body=JSON.parse(options.body),exercises=JSON.parse(body.input).exercises;assert.equal(exercises.length,1);return Response.json({id:'offline',status:'completed',usage:{input_tokens:100,output_tokens:50},output:[{content:[{type:'output_text',text:JSON.stringify({results:exercises.map(q=>({questionId:q.questionId,meaningCorrect:true,correctedGreek:q.direction==='english-greek'?q.referenceGreek:'',feedback:'Correct.'}))})}]}]});};
const invoke=async(handler,body)=>{const r=await handler(new Request('https://offline/api',{method:'POST',body:JSON.stringify(body)}));return {status:r.status,data:await r.json()};};
const otherCourse=randomUUID(),otherUser=randomUUID(),attempts=new Map();let total=0;
const authored={title:'Teacher questions',questions:[{id:'mc',choices:[{text:'A',correct:true},{text:'B',correct:false}]}],modes:[{type:'matching'}]};
try{
 for(let n=3;n<=48;n++){
  const slug=`lesson-${n}`,p=translationPracticePolicy(slug),id=randomUUID(),questions=translationBank(slug).activities['translation-practice'];
  await db.query('INSERT INTO lessons VALUES($1,$2,$3,$4,$5)',[id,module,slug,`Lesson ${n}`,n]);
  await db.query('INSERT INTO lesson_content_overrides VALUES($1,$2::jsonb)',[id,JSON.stringify({activities:{'grammar-exercises':authored}})]);
  const auth={email:'qa@example.invalid',password:'password',lessonSlug:slug,revision:p.practiceRevision,activityType:'translation-practice'};
  const complete=()=>invoke(progress,{email:auth.email,lessonSlug:slug,action:'complete_lesson'});
  const submit=body=>invoke(progress,{email:auth.email,lessonSlug:slug,action:'activity_passed',...body});
  assert.equal((await complete()).status,403,'Both exercise pages required');
  let current=(await invoke(state,auth)).data;auth.answerAttemptId=current.answerAttemptId;attempts.set(slug,current.answerAttemptId);
  assert.equal(current.entries.length,0);assert.equal(current.revealed,1);
  assert.equal((await invoke(state,{...auth,password:'wrong'})).status,401);
  assert.equal((await invoke(state,{...auth,action:'restart'})).status,409);
  const grammar={activityType:'grammar-exercises',activityRevision:p.grammarRevision,answers:[{questionId:'mc',choiceText:'A'}],score:0,passed:false};
  assert.equal((await submit({...grammar,activityMode:'matching',passed:true})).status,400);
  assert.equal((await submit({...grammar,activityRevision:p.legacyRevision,passed:true})).status,400,'Stale combined tab must reload');
  const gradedGrammar=await submit(grammar);assert.equal(gradedGrammar.status,200);assert.equal(gradedGrammar.data.score,100);
  assert.equal((await complete()).status,403,'Grammar alone is insufficient');
  for(const [i,q] of questions.entries()){
   const text=q.direction==='greek-english'?q.english:q.greek,token=randomUUID();
   const draft={...auth,action:'draft',questionId:q.id,text,token,previousToken:null};
   if(i===0&&n>3){assert.equal((await invoke(state,{...draft,answerAttemptId:attempts.get('lesson-3')})).status,409,'Other lesson attempt cannot write');}
   assert.equal((await invoke(state,draft)).status,200);
   const body={...auth,answers:[{questionId:q.id,text}],answerToken:token};
   if(i===0){
    assert.equal((await invoke(checking,{...body,lessonSlug:n===3?'lesson-4':'lesson-3'})).status,400,'Other lesson question rejected');
    assert.equal((await invoke(checking,{...body,answerAttemptId:randomUUID()})).status,409);
   }
   const checked=await invoke(checking,body);assert.equal(checked.status,200,JSON.stringify({slug,i,q,checked}));assert.equal(checked.data.results[0].passed,true);total++;
   assert.equal((await invoke(state,{...draft,text:'changed',previousToken:token,token:randomUUID()})).status,409,'Checked text immutable');
  }
  current=(await invoke(state,auth)).data;assert.equal(current.entries.length,16);assert.equal(current.revealed,16);
  const submission={activityType:'translation-practice',activityRevision:p.practiceRevision,answerAttemptId:auth.answerAttemptId,answers:current.entries.map(e=>({questionId:e.questionId,text:e.text})),translationCheckIds:current.entries.map(e=>e.checkId),score:0,passed:false};
  assert.equal((await submit({...submission,translationCheckIds:[]})).status,400);
  assert.equal((await submit({...submission,answers:submission.answers.slice(1)})).status,400);
  assert.equal((await submit({...submission,translationCheckIds:Array(16).fill(submission.translationCheckIds[0])})).status,400);
  assert.equal((await invoke(state,{...auth,action:'restart'})).status,409,'Must save grade first');
  activeCourse=otherCourse;assert.equal((await submit(submission)).status,404);assert.equal((await invoke(state,auth)).data.entries.length,0);activeCourse=course;
  activeUser=otherUser;assert.equal((await submit(submission)).status,400);assert.equal((await invoke(state,auth)).data.entries.length,0);activeUser=user;
  const rows=(await db.query('SELECT answers,results FROM translation_checks WHERE id::text=ANY($1::text[])',[submission.translationCheckIds])).rows;
  assert.equal(verifiedTranslations(rows,questions,submission.answers).length,16);assert.throws(()=>verifiedTranslations([rows[0],rows[0]],questions,submission.answers));
  const grade=await submit(submission);assert.equal(grade.status,200);assert.equal(grade.data.score,100);assert.equal(grade.data.passed,true);
  assert.equal((await invoke(state,auth)).data.savedResult.score,100);
  assert.equal((await complete()).status,200,'Both separate pages unlock completion');
  const restart=await invoke(state,{...auth,action:'restart'});assert.equal(restart.status,200);assert.notEqual(restart.data.answerAttemptId,auth.answerAttemptId);assert.equal(restart.data.entries.length,0);
  assert.equal((await complete()).status,200,'Earned completion survives restart');
  assert.equal((await db.query(`SELECT count(*)::int AS n FROM activity_events WHERE metadata->>'lessonSlug'=$1 AND event_type='exercise_completed'`,[slug])).rows[0].n,2,'Original grammar and translation grades retained');
  const before=(await db.query('SELECT count(*)::int n FROM activity_events')).rows[0].n;
  await db.query("INSERT INTO activity_events(user_id,course_id,event_type,metadata,occurred_at) VALUES($1,$2,'exercise_completed',$3::jsonb,now())",[oldUser,course,JSON.stringify({lessonSlug:slug,activityType:'grammar-exercises',activityRevision:p.legacyRevision,passed:true,score:100})]);
  assert.equal(await hasLegacyTranslationCompletion(db,oldUser,course,slug),true);assert.equal(await hasLegacyTranslationCompletion(db,oldUser,otherCourse,slug),false);
  activeUser=oldUser;assert.equal((await invoke(state,auth)).data.legacyComplete,true);assert.equal((await complete()).status,200,'Legacy combined completion retains credit');activeUser=user;
  assert.ok((await db.query('SELECT count(*)::int n FROM activity_events')).rows[0].n>=before+1);
 }
 const projections=await db.query(`SELECT metadata->>'lessonSlug' AS slug FROM activity_events WHERE user_id=$1 AND event_type='exercise_completed' AND (${IS_LIST_GRADE}) AND ${CURRENT_LIST_GRADE}`,[user]);
 assert.equal(projections.rows.length,46,'Each saved list grade matches its own retained checkpoint');
 const dashboardClient={query:(sql,args)=>/FROM public\.(activity_events|lessons|lesson_progress)\b/.test(sql)?db.query(sql,args):Promise.resolve({rows:[]})};
 const dashboard=await buildProgress(dashboardClient,oldUser,course);
 assert.equal(dashboard.practiceCompleted,46,'One coin per legacy combined exercise');
 const current=await buildProgress(dashboardClient,user,course);
 assert.equal(current.practiceCompleted,92,'Count separate grammar and translation sets even after restart');
 assert.ok(current.achievements.some(item=>item.slug==='first-translation'));
 for(let n=3;n<=48;n++){const p=translationPracticePolicy(`lesson-${n}`);assert.ok(dashboard.completedExerciseRevisions[p.slug].includes(p.grammarRevision));assert.ok(dashboard.completedExerciseRevisions[p.slug].includes(p.practiceRevision));}
 assert.ok(!dashboard.recentActivity.some(a=>a.title==='Translation Exercises checkpoint'),'Checkpoints stay out of dashboard activity');
 const p2=translationPracticePolicy('lesson-2'),q2=translationBank('lesson-2').activities['translation-practice'][0],fixtureUser=randomUUID(),legacy={kind:'lesson2-translation-list-state',lessonSlug:'lesson-2',activityRevision:'lesson-2-translation-list-v2',attemptId:randomUUID(),version:1,revealed:1,entries:{[q2.id]:{text:'Previously saved Lesson 2 draft',token:'existing-token'}}};
 const fixture=(await db.query("INSERT INTO activity_events(user_id,course_id,event_type,metadata,occurred_at) VALUES($1,$2,'custom',$3::jsonb,now()) RETURNING id",[fixtureUser,course,JSON.stringify(legacy)])).rows[0].id;
 activeUser=fixtureUser;const restored=(await invoke(state,{email:'qa@example.invalid',password:'password',lessonSlug:p2.slug,revision:p2.practiceRevision})).data;assert.equal(restored.answerAttemptId,legacy.attemptId);assert.equal(restored.entries[0].text,legacy.entries[q2.id].text);assert.deepEqual((await db.query('SELECT metadata FROM activity_events WHERE id=$1',[fixture])).rows[0].metadata,legacy,'Existing Lesson 2 checkpoint is read without rewriting');activeUser=user;
 assert.equal(total,736);
 console.log('Passed all 46 additional lessons: 736 checks; independent saved state; server grades and both-page gates; stale and cross-lesson/user/course isolation; retained attempts, grades and legacy completion. No external requests or production writes.');
}finally{pg.Client.prototype.query=original.query;pg.Client.prototype.connect=original.connect;pg.Client.prototype.end=original.end;globalThis.fetch=original.fetch;globalThis.Netlify=original.netlify;if(original.env===undefined)delete process.env.DATABASE_URL;else process.env.DATABASE_URL=original.env;await db.close();}
