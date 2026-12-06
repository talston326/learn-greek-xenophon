import {authenticatedCourseUser} from './_shared/admin-access.mts';
import {createDatabaseClient,getConnectionString} from './_shared/course-auth.mts';
import {reportRange,USAGE_AGGREGATES} from './_shared/ai-usage.mts';
const respond=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
export default async(request:Request)=>{
  if(request.method!=='POST')return respond({error:'Method not allowed.'},405);
  let body:any,range;
  try {body=await request.json();range=reportRange(body.from,body.to);}catch(error){return respond({error:error instanceof Error?error.message:'Invalid request.'},400);}
  if(body.activeRole!=='administrator')return respond({error:'Administrator access is required.'},403);
  const connection=getConnectionString();if(!connection)return respond({error:'Usage reporting is unavailable.'},503);
  const client=createDatabaseClient(connection);
  try{
    await client.connect();
    const user=await authenticatedCourseUser(client,body.accountEmail,body.password);
    if(!user)return respond({error:'Sign in again to view usage.'},401);
    if(!user.administrator)return respond({error:'Administrator access is required.'},403);
    // One snapshot for totals and both breakdowns. Never return answers or identities.
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const params=[user.course_id,range.start,range.end];
    const where='FROM public.translation_checks WHERE course_id=$1 AND created_at >= $2::timestamptz AND created_at < $3::timestamptz';
    const totals=(await client.query(`SELECT ${USAGE_AGGREGATES} ${where}`,params)).rows[0];
    const breakdown=async(unit:'day'|'month')=>(await client.query(`SELECT to_char(date_trunc('${unit}',created_at AT TIME ZONE 'UTC'),'${unit==='day'?'YYYY-MM-DD':'YYYY-MM'}') AS period, ${USAGE_AGGREGATES} ${where} GROUP BY 1 ORDER BY 1`,params)).rows;
    const daily=await breakdown('day'),monthly=await breakdown('month');
    await client.query('COMMIT');
    return respond({timezone:'UTC',from:body.from,to:body.to,totals,daily,monthly});
  }catch(error){await client.query('ROLLBACK').catch(()=>{});console.error('AI usage report unavailable.');return respond({error:'Usage reporting is unavailable. Please try again.'},503);}
  finally{await client.end();}
};
export const config={path:'/api/ai-usage',method:'POST'};
