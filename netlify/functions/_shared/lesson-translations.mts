import {PILOT_SLUG,PILOT_GRAMMAR_REVISION,PILOT_PRACTICE_REVISION,PILOT_LEGACY_REVISION} from './translation-pilot.mts';
import lessonFour from '../../../content/lessons/lesson-4-language-study.json' with {type:'json'};
import first from '../../../content/lesson-1-translations.json' with {type:'json'};
import required from '../../../content/grammar-translations.json' with {type:'json'};
import {withLessonOneAI, publicActivities} from './lesson-1-ai.mts';
export {publicActivities};
export type TranslationQuestion = {id:string;type:string;direction:string;prompt:string;greek:string;english:string;objective?:string;category?:string};
export function translationBank(slug: string): {revision:string;activities:Record<string,TranslationQuestion[]>} | null {
  if(slug==='lesson-1')return {...first, revision:first.revision+'-rough-v2'};
  const lesson=(required.lessons as Record<string,any>)[slug];
  if(slug===PILOT_SLUG && lesson)return {revision:PILOT_PRACTICE_REVISION,activities:{'translation-practice':lesson.questions}};
  return lesson ? {revision:lesson.revision,activities:{'grammar-exercises':lesson.questions}} : null;
}
// Additive presentation only: existing published text, questions, and modes stay intact.
export function withLessonAI(slug:string, activities:any, enabled:boolean) {
  if(slug==='lesson-1')return withLessonOneAI(activities,enabled);
  const bank=translationBank(slug);
  if(!bank)return activities;
  const activity=activities?.['grammar-exercises'] || (slug==='lesson-4' ? lessonFour.activities['grammar-exercises'] : {title:'Grammar Exercises',questions:[]});
  if(slug===PILOT_SLUG) {
    const practice=bank.activities['translation-practice'];
    const ids=new Set(practice.map(q=>q.id));
    const {translationRevision,requiredTranslations,...original}=activity;
    return {...activities,
      'grammar-exercises':{...original,authoritative:true,required:true,requireAllAnswers:true,requiredMainExercises:true,
        revision:PILOT_GRAMMAR_REVISION,legacyCompletionRevision:PILOT_LEGACY_REVISION,
        questions:(activity.questions || []).filter((q:any)=>!ids.has(q.id))},
      'translation-practice':{title:'Translation practice',authoritative:true,required:true,oneSentenceAtATime:true,
        revision:PILOT_PRACTICE_REVISION,translationRevision:PILOT_PRACTICE_REVISION,legacyCompletionRevision:PILOT_LEGACY_REVISION,
        instructions:'Translate one sentence at a time. Press Enter to check and continue. Complete eight sentences in each direction. Accent corrections are shown without lowering your score; rough breathing must be correct.',
        questions:practice}};
  }
  const additions=bank.activities['grammar-exercises'];
  const ids=new Set(additions.map(q=>q.id));
  const instructions='Complete every question, including 8 English-to-Greek and 8 Greek-to-English sentences. Ordinary accent errors do not lower your score; feedback shows the correct placement. Rough breathing must be correct. Other exercise modes are optional practice.';
  return {...activities,'grammar-exercises':{...activity,authoritative:true,required:true,
    requireAllAnswers:true,requiredTranslations:true,translationRevision:bank.revision,
    revision:bank.revision,
    instructions:activity.instructions?.includes(instructions) ? activity.instructions : [activity.instructions,instructions].filter(Boolean).join(' '),
    questions:[...(activity.questions || []).filter((q:any)=>!ids.has(q.id)),...additions]}};
}
// Receipts must cover every translation once, with exactly the text now submitted.
export function verifiedTranslations(receipts:any[], questions:TranslationQuestion[], answers:any[]) {
  const expected=new Set(questions.filter(q=>q.type==='translation').map(q=>q.id));
  const seen=new Set<string>();
  const verified:any[]=[];
  for(const receipt of receipts)for(const result of receipt.results || []) {
    const answer=receipt.answers?.find((a:any)=>a.questionId===result.questionId);
    if(!expected.has(result.questionId) || seen.has(result.questionId) || !answer ||
      typeof result.passed!=='boolean' || answers.find(a=>a.questionId===result.questionId)?.text!==answer.text)
      throw new Error('Check every current translation again before submitting.');
    seen.add(result.questionId);verified.push({...result,text:answer.text});
  }
  if(seen.size!==expected.size)throw new Error('Check all 16 required translations before submitting.');
  return verified;
}
