import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {translationBank,withLessonAI,publicActivities} from '../netlify/functions/_shared/lesson-translations.mts';
import {gradeTranslation} from '../netlify/functions/_shared/translation-rubric.mts';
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
  assert.equal(withLessonAI(slug,original,false)['translation-practice'].required,true);
  for(const q of Object.values(publicActivities(view)).flatMap(a=>a.questions||[]).filter(q=>q.type==='translation')) {
    assert.equal(q.greek,undefined);assert.equal(q.english,undefined);
  }
}
assert.equal(withLessonAI('lesson-4',{},true)['grammar-exercises'].questions.length,28,'Preserve Lesson 4 browser fallback questions');
assert.equal(withLessonAI('lesson-5',{},true)['grammar-exercises'].questions.length,0,'Create a separate Lesson 5 grammar activity');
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

// End-to-end SQL checks for all 46 additional lessons are in verify-translation-practice-rollout.mjs.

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
for(let n=3;n<=48;n++){
  const slug=`lesson-${n}`,revision=`${slug}-grammar-separate-v1`;
  assert.equal(await context.window.xenophonLessonProgress.recordActivityResult({lessonSlug:slug,activityType:'grammar-exercises',activityRevision:revision,answers:[],score:100,passed:true}),null,'Separated grammar must save a server grade before recording a pass');
  assert.equal(session.progress.completedExercises,undefined);
  session.progress.completedExerciseRevisions={[slug]:[bank.lessons[slug].revision]};
  for(const kind of ['grammar-exercises','translation-practice'])assert.equal(context.window.xenophonLessonProgress.isActivityPassed(slug,kind,80,`${slug}-${kind==='grammar-exercises'?'grammar-separate-v1':'translation-list-v2'}`,bank.lessons[slug].revision),true,'Earlier combined completion remains valid');
  session.progress.completedExerciseRevisions={};
}
console.log('Passed: 47 balanced sixteen-sentence sets; preserved questions/modes; private references; accent placement and rough breathing; bounded browser batches; failed-save protection. No external requests or database changes.');
