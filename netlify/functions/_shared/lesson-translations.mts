import {translationPracticePolicy} from './translation-practice-policy.mts';
import lessonFour from '../../../content/lessons/lesson-4-language-study.json' with {type:'json'};
import first from '../../../content/lesson-1-translations.json' with {type:'json'};
import required from '../../../content/grammar-translations.json' with {type:'json'};
import {withLessonOneAI, publicActivities} from './lesson-1-ai.mts';
export {publicActivities};
export type TranslationQuestion = {id:string;type:string;direction:string;prompt:string;greek:string;english:string;objective?:string;category?:string};
export function translationBank(slug: string): {revision:string;activities:Record<string,TranslationQuestion[]>} | null {
  if(slug==='lesson-1')return {...first, revision:first.revision+'-rough-v2'};
  const lesson=(required.lessons as Record<string,any>)[slug],policy=translationPracticePolicy(slug);
  return lesson && policy ? {revision:policy.practiceRevision,activities:{'translation-practice':
    [...lesson.questions].sort((a,b)=>Number(a.direction==='english-greek')-Number(b.direction==='english-greek'))}} : null;
}
const previousCombinedInstructions='Complete every question, including 8 English-to-Greek and 8 Greek-to-English sentences. Ordinary accent errors do not lower your score; feedback shows the correct placement. Rough breathing must be correct. Other exercise modes are optional practice.';
// Project existing lesson questions into separate grammar and translation pages.
// No authoring content or learner records are rewritten by this presentation.
export function withLessonAI(slug:string, activities:any, enabled:boolean) {
  if(slug==='lesson-1')return withLessonOneAI(activities,enabled);
  const bank=translationBank(slug),policy=translationPracticePolicy(slug);
  if(!bank || !policy)return activities;
  const activity=activities?.['grammar-exercises'] || (slug==='lesson-4' ? lessonFour.activities['grammar-exercises'] : {title:'Grammar Exercises',questions:[]});
  const practice=bank.activities['translation-practice'];
  const ids=new Set(practice.map(q=>q.id));
  const {translationRevision,requiredTranslations,...original}=activity;
  if(typeof original.instructions==='string' && original.instructions.includes(previousCombinedInstructions)) {
    original.instructions=original.instructions.replace(previousCombinedInstructions,'').trim();
    if(!original.instructions)delete original.instructions;
  }
  return {...activities,
    'grammar-exercises':{...original,authoritative:true,required:true,requireAllAnswers:true,requiredMainExercises:true,
      revision:policy.grammarRevision,legacyCompletionRevision:policy.legacyRevision,
      questions:(activity.questions || []).filter((q:any)=>!ids.has(q.id))},
    'translation-practice':{title:'Translation Exercises',authoritative:true,required:true,expandingList:true,
      revision:policy.practiceRevision,translationRevision:policy.practiceRevision,legacyCompletionRevision:policy.legacyRevision,
      instructions:'',questions:practice}};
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
