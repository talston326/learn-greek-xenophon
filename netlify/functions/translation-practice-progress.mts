import {authenticatedCourseUser} from './_shared/admin-access.mts';
import {createDatabaseClient,getConnectionString,normalizeEmail} from './_shared/course-auth.mts';
import {translationBank} from './_shared/lesson-translations.mts';
import {PILOT_SLUG,PILOT_PRACTICE_REVISION,hasLegacyPilotCompletion} from './_shared/translation-pilot.mts';
const respond=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
export default async(request:Request)=>{
  if(request.method!=='POST')return respond({error:'Method not allowed.'},405);
  let body:any;try{body=await request.json();}catch{return respond({error:'Invalid request.'},400);}
  if(body?.lessonSlug!==PILOT_SLUG || body?.revision!==PILOT_PRACTICE_REVISION)return respond({error:'Reload the current Lesson 2 Translation practice.'},400);
  const connection=getConnectionString();if(!connection)return respond({error:'Saved practice is temporarily unavailable.'},503);
  const client=createDatabaseClient(connection);
  try{
    await client.connect();const user=await authenticatedCourseUser(client,normalizeEmail(body.email),body.password);
    if(!user)return respond({error:'Sign in again to resume your practice.'},401);
    const questions=translationBank(PILOT_SLUG)!.activities['translation-practice'];
    const rows=(await client.query(`SELECT DISTINCT ON (answers->0->>'questionId') id,answers,results,created_at
      FROM public.translation_checks WHERE user_id=$1 AND course_id=$2 AND activity_type='translation-practice'
      AND revision=$3 AND status='complete'
      ORDER BY answers->0->>'questionId',COALESCE((results->0->>'passed')::boolean,false) DESC,created_at DESC,id DESC`,[user.id,user.course_id,PILOT_PRACTICE_REVISION])).rows;
    const entries=rows.flatMap((row:any)=>{
      const answer=row.answers?.[0],result=row.results?.[0];
      if(!answer || !result || answer.questionId!==result.questionId || !questions.some(q=>q.id===answer.questionId))return [];
      return [{questionId:answer.questionId,checkId:row.id,text:answer.text,result,checkedAt:row.created_at}];
    });
    const saved=(await client.query(`SELECT metadata FROM public.activity_events WHERE user_id=$1 AND course_id=$2
      AND event_type='exercise_completed' AND metadata->>'lessonSlug'=$3 AND metadata->>'activityType'='translation-practice'
      AND metadata->>'activityRevision'=$4 ORDER BY occurred_at DESC LIMIT 1`,[user.id,user.course_id,PILOT_SLUG,PILOT_PRACTICE_REVISION])).rows[0]?.metadata;
    return respond({entries,savedResult:saved,legacyComplete:await hasLegacyPilotCompletion(client,user.id,user.course_id)});
  }catch{console.error('Translation practice progress unavailable.');return respond({error:'Could not load your saved practice. Please try again.'},503);}
  finally{await client.end();}
};
export const config={path:'/api/translation-practice-progress',method:'POST'};
