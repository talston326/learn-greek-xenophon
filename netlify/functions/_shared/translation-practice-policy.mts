import required from '../../../content/grammar-translations.json' with {type:'json'};

export const LEGACY_LIST_STATE_KIND='lesson2-translation-list-state';
export const LIST_STATE_KIND='translation-list-state';
export type TranslationPracticePolicy={
  slug:string; grammarRevision:string; practiceRevision:string;
  legacyRevision:string; previousPracticeRevision:string|null; stateKind:string;
};

// Lesson 2 keeps its deployed identities so existing attempts resume unchanged.
// Other lessons retain their old combined revision as earned completion credit.
export function translationPracticePolicy(slug:unknown):TranslationPracticePolicy|null {
  if(typeof slug!=='string' || !/^lesson-([2-9]|[1-3][0-9]|4[0-8])$/.test(slug))return null;
  const lesson=(required.lessons as Record<string,any>)[slug];
  if(!lesson)return null;
  return {slug,grammarRevision:`${slug}-grammar-separate-v1`,practiceRevision:`${slug}-translation-list-v2`,
    legacyRevision:lesson.revision,previousPracticeRevision:slug==='lesson-2'?'lesson-2-translation-practice-v1':null,
    stateKind:slug==='lesson-2'?LEGACY_LIST_STATE_KIND:LIST_STATE_KIND};
}

export async function hasLegacyTranslationCompletion(client:any,userId:string,courseId:string,slug:string) {
  const policy=translationPracticePolicy(slug);if(!policy)return false;
  const result=await client.query(`SELECT 1 WHERE EXISTS (
    SELECT 1 FROM public.lesson_progress p JOIN public.lessons l ON l.id=p.lesson_id
    JOIN public.modules m ON m.id=l.module_id WHERE p.user_id=$1 AND m.course_id=$2 AND l.slug=$3 AND p.status='completed'
  ) OR EXISTS (
    SELECT 1 FROM public.activity_events WHERE user_id=$1 AND course_id=$2
    AND event_type='exercise_completed' AND metadata->>'lessonSlug'=$3
    AND ((metadata->>'activityType'='grammar-exercises' AND metadata->>'activityRevision'=$4)
      OR (metadata->>'activityType'='translation-practice' AND metadata->>'activityRevision'=$5))
    AND metadata->>'passed'='true'
  )`,[userId,courseId,slug,policy.legacyRevision,policy.previousPracticeRevision]);
  return Boolean(result.rowCount);
}
