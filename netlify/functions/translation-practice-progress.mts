import {authenticatedCourseUser} from './_shared/admin-access.mts';
import {createDatabaseClient,getConnectionString,normalizeEmail} from './_shared/course-auth.mts';
import {translationBank} from './_shared/lesson-translations.mts';
import {translationPracticePolicy,hasLegacyTranslationCompletion} from './_shared/translation-practice-policy.mts';
import {initializeList,restartList,draftListAnswer} from './_shared/translation-list-state.mts';
const respond=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
export default async(request:Request)=>{
 if(request.method!=='POST')return respond({error:'Method not allowed.'},405);
 let body:any;try{body=await request.json();}catch{return respond({error:'Invalid request.'},400);}
 const policy=translationPracticePolicy(body?.lessonSlug);
 if(!policy || body?.revision!==policy.practiceRevision)return respond({error:'Reload the current Translation Exercises.'},400);
 const questions=translationBank(policy.slug)!.activities['translation-practice'];
 if(body.action && !['draft','restart'].includes(body.action))return respond({error:'Invalid request.'},400);
 if(body.action==='draft' && (!questions.some(q=>q.id===body.questionId) || typeof body.text!=='string' || body.text.length>600 || typeof body.token!=='string' || !/^[a-zA-Z0-9-]{1,80}$/.test(body.token)))return respond({error:'Invalid answer.'},400);
 const connection=getConnectionString();if(!connection)return respond({error:'Saved exercises are temporarily unavailable.'},503);
 const client=createDatabaseClient(connection);
 try{
  await client.connect();const user=await authenticatedCourseUser(client,normalizeEmail(body.email),body.password);
  if(!user)return respond({error:'Sign in again to resume your exercises.'},401);
  if(body.action==='draft'){
   const version=await draftListAnswer(client,user.id,user.course_id,body.questionId,body.text.trim().normalize('NFC'),body.token,body.previousToken ?? null,body.answerAttemptId,policy);
   if(version===null)return respond({error:'This answer was already checked or the attempt changed. Reload the exercises.'},409);
   return respond({answerStateVersion:version});
  }
  const state=body.action==='restart' ? await restartList(client,user.id,user.course_id,body.answerAttemptId,questions,policy) : await initializeList(client,user.id,user.course_id,policy);
  if(!state)return respond({error:'Finish recording this attempt before starting over.'},409);
  const entries=state.metadata.entries;
  const ids=Object.values(entries).map((entry:any)=>entry.checkId).filter(Boolean);
  const receipts=ids.length?(await client.query(`SELECT id,answers,results FROM public.translation_checks WHERE id::text=ANY($1::text[]) AND user_id=$2 AND course_id=$3 AND activity_type='translation-practice' AND revision=$4 AND status='complete'`,[ids,user.id,user.course_id,policy.practiceRevision])).rows:[];
  const output=questions.flatMap(q=>{
   const entry=entries[q.id];if(!entry)return [];
   const receipt=receipts.find((r:any)=>r.id===entry.checkId),answer=receipt?.answers?.[0],result=receipt?.results?.[0];
   const valid=answer?.questionId===q.id && answer.text===entry.text && result?.questionId===q.id && typeof result.passed==='boolean';
   return [{questionId:q.id,text:entry.text,token:entry.token,...(valid?{checkId:entry.checkId,result}:{})}];
  });
  const saved=(await client.query(`SELECT metadata FROM public.activity_events WHERE user_id=$1 AND course_id=$2 AND event_type='exercise_completed'
   AND metadata->>'lessonSlug'=$3 AND metadata->>'activityType'='translation-practice' AND metadata->>'activityRevision'=$4
   AND metadata->>'answerStateVersion'=$5 AND metadata->>'answerAttemptId'=$6 ORDER BY occurred_at DESC LIMIT 1`,[user.id,user.course_id,policy.slug,policy.practiceRevision,String(state.metadata.version),state.metadata.attemptId])).rows[0]?.metadata;
  return respond({answerAttemptId:state.metadata.attemptId,entries:output,revealed:state.metadata.revealed,answerStateVersion:state.metadata.version,savedResult:saved,legacyComplete:await hasLegacyTranslationCompletion(client,user.id,user.course_id,policy.slug)});
 }catch{console.error('Translation list progress unavailable.');return respond({error:'Could not save or load your answer. Please try again.'},503);}
 finally{await client.end();}
};
export const config={path:'/api/translation-practice-progress',method:'POST'};
