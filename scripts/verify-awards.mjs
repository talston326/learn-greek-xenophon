import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {createRequire} from "node:module";
import catalog from "../achievement-catalog.js";
import {localReceipt,readAwards,saveReceipts,summarizeAwards} from "../netlify/functions/_shared/awards.mts";

const at="2026-11-01T00:00:00Z";
const lessons=Array.from({length:48},(_,i)=>({slug:"lesson-"+(i+1),at}));
const translation={at,type:"translation-practice",lesson:"lesson-2",revision:"lesson-2-translation-list-v2",attempt:"first",passed:"false"};
const grammar={at,type:"grammar-exercises",lesson:"lesson-3",round:"first"};
const exam={at,type:"module-exam",lesson:"lesson-12",revision:"module-1-exam-v1",passed:"true"};
const tests=[exam,{type:"lesson-quiz"},{...grammar,round:"incomplete"}];
const events=[...tests,translation,translation,{...translation,attempt:"second"},grammar,grammar];
const facts=summarizeAwards(events,[],[],lessons);
const earned=m=>catalog.computeEarnedAchievements(m).map(a=>a.slug);
assert.equal(facts.practiceSessions,3);
assert.equal(facts.fullTranslation,true);
assert.equal(earned(facts)[0],"student-of-socrates");
assert(!earned({...facts,completedLessons:["lesson-48"],fullCourseCompleted:true}).includes("student-of-socrates"));
assert(!earned({...facts,moduleOneExamPassed:false}).includes("wisdom"));
assert(!earned({...facts,moduleOneExamPassed:false}).includes("student-of-socrates"));
assert.equal(summarizeAwards(tests,[],[],lessons).practiceSessions,0);
const mock=[{slug:"intro-1",at},...lessons];
assert.equal(summarizeAwards([{seed:"example",type:"translation"}],[],[],mock,true).practiceSessions,509);
assert.equal(summarizeAwards([grammar],[],[],mock,true).practiceSessions,510);
assert.equal(summarizeAwards([],[],[],mock,false).practiceSessions,0);
assert.equal(summarizeAwards([],[],[],[{slug:"lesson-1",at:"2027-01-01"}],true).practiceSessions,0);
const receipt=(kind,fields)=>localReceipt({id:randomUUID(),kind,...fields});
const sections=["letters","letters-practice","letters-matching","diphthongs","diphthongs-practice","consonants","consonants-practice"];
const drills=sections.map(section=>receipt("unit",{section,mastered:true}));
const additions=[...drills,receipt("principal",{total:5}),receipt("refresher",{total:24}),receipt("words",{words:["λόγος","λόγος"]})];
assert.equal(receipt("principal",{total:4}),null);
assert.equal(receipt("exam",{total:40}),null);
const full=summarizeAwards([...events,...additions.map(receipt=>({receipt,id:receipt.id,at}))],
  Array.from({length:99},(_,i)=>({lemma:"λέξις"+i,at})),lessons.slice(0,24),lessons);
assert.equal(full.practiceSessions,9);
assert.equal(full.vocabularyMastered,100);
assert.equal(earned(full).length,10);
assert.equal(earned({...full,unitSections:6,vocabularyMastered:99,readingsSubmitted:23}).length,7);
console.log("Medals, repeat attempts, Unicode, mock balances, incomplete rounds and exam gates verified.");

if(process.argv.includes("--database")) {
  const {PGlite}=createRequire(import.meta.url)("@electric-sql/pglite");
  const db=new PGlite();
  try {
    await db.exec(`
      CREATE TABLE activity_events(id uuid primary key,user_id uuid,course_id uuid,event_type text,title text,metadata jsonb,occurred_at timestamptz default now());
      CREATE TABLE user_roles(user_id uuid,role_id text);
      CREATE TABLE lesson_progress(user_id uuid,lesson_id uuid,status text,completed_at timestamptz);
      CREATE TABLE flashcard_reviews(user_id uuid,course_id uuid,vocabulary_item_id uuid,last_reviewed_at timestamptz,confidence_level int);
      CREATE TABLE vocabulary_items(id uuid,lemma text);
      CREATE TABLE lessons(id uuid,slug text,module_id uuid);
      CREATE TABLE modules(id uuid,course_id uuid);
      CREATE TABLE user_reading_translations(lesson_slug text,user_id uuid,submitted_at timestamptz);
    `);
    const user=randomUUID(),course=randomUUID();
    await saveReceipts(db,user,course,additions);
    await saveReceipts(db,user,course,additions);
    const awards=await readAwards(db,user,course);
    assert.equal(awards.practiceSessions,6);
    assert.equal(awards.unitSections,7);
    assert.equal(awards.vocabularyMastered,1);
    assert.equal((await readAwards(db,randomUUID(),course)).practiceSessions,0);
    assert.equal((await readAwards(db,user,randomUUID())).practiceSessions,0);
    console.log("Postgres award storage, retry safety and account separation passed.");
  } finally {await db.close()}
}
