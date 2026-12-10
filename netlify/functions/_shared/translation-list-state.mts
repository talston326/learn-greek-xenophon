import {randomUUID} from 'node:crypto';
import {PILOT_SLUG,PILOT_PRACTICE_REVISION} from './translation-pilot.mts';
export const STATE_KIND='lesson2-translation-list-state';
const fresh=()=>({kind:STATE_KIND,lessonSlug:PILOT_SLUG,activityRevision:PILOT_PRACTICE_REVISION,attemptId:randomUUID(),version:0,revealed:1,entries:{}});
export async function lockList(client:any,user:string,course:string){
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[STATE_KIND+course+user]);
  return readList(client,user,course,true);
}
export async function readList(client:any,user:string,course:string,lock=false){
  const row=(await client.query(`SELECT id,metadata FROM public.activity_events WHERE user_id=$1 AND course_id=$2
    AND event_type='custom' AND metadata->>'kind'=$3 AND metadata->>'activityRevision'=$4 ORDER BY occurred_at DESC,id DESC LIMIT 1 ${lock?'FOR UPDATE':''}`,[user,course,STATE_KIND,PILOT_PRACTICE_REVISION])).rows[0];
  return {id:row?.id,metadata:row?.metadata || fresh()};
}
async function writeList(client:any,user:string,course:string,state:any){
  if(state.id)await client.query('UPDATE public.activity_events SET metadata=$2::jsonb WHERE id=$1',[state.id,JSON.stringify(state.metadata)]);
  else state.id=(await client.query(`INSERT INTO public.activity_events(user_id,course_id,event_type,title,xp_delta,metadata,occurred_at)
    VALUES($1,$2,'custom','Translation Exercises checkpoint',0,$3::jsonb,now()) RETURNING id`,[user,course,JSON.stringify(state.metadata)])).rows[0].id;
}
export async function initializeList(client:any,user:string,course:string){
  await client.query('BEGIN');try{const state=await lockList(client,user,course);if(!state.id)await writeList(client,user,course,state);await client.query('COMMIT');return state;}catch(error){await client.query('ROLLBACK');throw error;}
}
export async function restartList(client:any,user:string,course:string,attemptId:string,questions:any[]){
  await client.query('BEGIN');try{
    const state=await lockList(client,user,course);
    if(state.metadata.attemptId!==attemptId || questions.some(q=>!state.metadata.entries[q.id]?.checkId)){await client.query('ROLLBACK');return null;}
    const saved=await client.query(`SELECT 1 FROM public.activity_events WHERE user_id=$1 AND course_id=$2 AND event_type='exercise_completed'
      AND metadata->>'activityRevision'=$3 AND metadata->>'answerAttemptId'=$4 AND metadata->>'answerStateVersion'=$5 LIMIT 1`,[user,course,PILOT_PRACTICE_REVISION,attemptId,String(state.metadata.version)]);
    if(!saved.rowCount){await client.query('ROLLBACK');return null;}
    const next={id:undefined,metadata:fresh()};await writeList(client,user,course,next);await client.query('COMMIT');return next;
  }catch(error){await client.query('ROLLBACK');throw error;}
}
export async function draftListAnswer(client:any,user:string,course:string,questionId:string,text:string,token:string,previousToken:string|null,attemptId:string){
  await client.query('BEGIN');try{
    const state=await lockList(client,user,course),old=state.metadata.entries[questionId];
    if(state.metadata.attemptId!==attemptId || old?.checkId){await client.query('ROLLBACK');return null;}
    if((old?.token ?? null)!==previousToken && old?.token!==token){await client.query('ROLLBACK');return null;}
    if(old?.token!==token || old?.text!==text){state.metadata.entries[questionId]={text,token};state.metadata.version++;await writeList(client,user,course,state);}
    await client.query('COMMIT');return state.metadata.version;
  }catch(error){await client.query('ROLLBACK');throw error;}
}
export async function verifyListAnswer(client:any,user:string,course:string,questionId:string,text:string,token:string,attemptId:string){
  const state=await readList(client,user,course),entry=state.metadata.entries[questionId];
  return state.metadata.attemptId===attemptId && entry?.text===text && entry?.token===token;
}
export async function attachListReceipt(client:any,user:string,course:string,questionId:string,text:string,token:string,checkId:string,position:number,attemptId:string){
  await client.query('BEGIN');try{
    const state=await lockList(client,user,course),entry=state.metadata.entries[questionId];
    if(state.metadata.attemptId!==attemptId || !entry || (entry.checkId && entry.checkId!==checkId) || entry.text!==text || entry.token!==token){await client.query('ROLLBACK');return null;}
    if(entry.checkId!==checkId){entry.checkId=checkId;state.metadata.revealed=Math.max(state.metadata.revealed,Math.min(16,position+2));state.metadata.version++;await writeList(client,user,course,state);}
    await client.query('COMMIT');return state.metadata.version;
  }catch(error){await client.query('ROLLBACK');throw error;}
}
export function assertCurrentList(state:any,questions:any[],answers:any[],ids:string[],attemptId:string){
  if(state.metadata.attemptId!==attemptId)throw new Error('This attempt changed. Reload the exercises.');
  if(questions.length!==16 || answers.length!==16)throw new Error('Check all sixteen current answers.');
  for(const question of questions){const entry=state.metadata.entries[question.id],answer=answers.find(a=>a.questionId===question.id);
    if(!entry?.checkId || !ids.includes(entry.checkId) || entry.text!==answer?.text)throw new Error('An answer changed. Recheck it before saving the grade.');
  }
}
// A previously passing grade is current only while its answer checkpoint matches.
export const CURRENT_LIST_GRADE=`EXISTS(SELECT 1 FROM public.activity_events checkpoint
  WHERE checkpoint.user_id=public.activity_events.user_id AND checkpoint.course_id=public.activity_events.course_id
  AND checkpoint.event_type='custom' AND checkpoint.metadata->>'kind'='${STATE_KIND}'
  AND checkpoint.metadata->>'activityRevision'='${PILOT_PRACTICE_REVISION}'
  AND checkpoint.metadata->>'attemptId'=public.activity_events.metadata->>'answerAttemptId'
  AND checkpoint.metadata->>'version'=public.activity_events.metadata->>'answerStateVersion')`;
