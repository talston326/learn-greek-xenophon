// Lesson 2 is the only pilot. The previous combined completion remains valid.
export const PILOT_SLUG='lesson-2';
export const PILOT_GRAMMAR_REVISION='lesson-2-grammar-separate-v1';
export const PILOT_PREVIOUS_REVISION='lesson-2-translation-practice-v1';
export const PILOT_PRACTICE_REVISION='lesson-2-translation-list-v2';
export const PILOT_LEGACY_REVISION='lesson-2-grammar-sentences-2026-12-06-rough-v2';
export async function hasLegacyPilotCompletion(client:any,userId:string,courseId:string) {
  const result=await client.query(`SELECT 1 WHERE EXISTS (
    SELECT 1 FROM public.lesson_progress p JOIN public.lessons l ON l.id=p.lesson_id
    JOIN public.modules m ON m.id=l.module_id WHERE p.user_id=$1 AND m.course_id=$2 AND l.slug=$3 AND p.status='completed'
  ) OR EXISTS (
    SELECT 1 FROM public.activity_events WHERE user_id=$1 AND course_id=$2
    AND event_type='exercise_completed' AND metadata->>'lessonSlug'=$3
    AND ((metadata->>'activityType'='grammar-exercises' AND metadata->>'activityRevision'=$4) OR (metadata->>'activityType'='translation-practice' AND metadata->>'activityRevision'=$5)) AND metadata->>'passed'='true'
  )`,[userId,courseId,PILOT_SLUG,PILOT_LEGACY_REVISION,PILOT_PREVIOUS_REVISION]);
  return Boolean(result.rowCount);
}
