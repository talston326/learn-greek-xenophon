import {LIST_INSTRUCTIONS,gradeListTranslation} from './_shared/translation-list-rubric.mts';
import {attachListReceipt,verifyListAnswer} from './_shared/translation-list-state.mts';
import {quickTranslation} from './_shared/answer-key.mts';
import {translationPracticePolicy} from './_shared/translation-practice-policy.mts';
import {TRANSLATION_MODEL,TRANSLATION_PRICING,tokenUsage} from './_shared/ai-usage.mts';
import {readSitePolicy} from './_shared/site-policy.mts';
import {authenticatedCourseUser} from './_shared/admin-access.mts';
import {translationBank} from './_shared/lesson-translations.mts';
import { createDatabaseClient, getConnectionString, normalizeEmail } from './_shared/course-auth.mts';
import { gradeTranslation, TRANSLATION_INSTRUCTIONS } from './_shared/translation-rubric.mts';
import {translationContentVersion} from './_shared/translation-content-version.mts';

function respond(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}
export default async (request: Request) => {
  if (request.method !== 'POST') return respond({ error: 'Method not allowed.' }, 405);
  let body;
  try { body = await request.json(); } catch { return respond({ error: 'Invalid request.' }, 400); }
  const activityType = body?.activityType;
  const bank = translationBank(body?.lessonSlug);
  const questions = bank?.activities[activityType];
  const email = normalizeEmail(body?.email);
  const answers = body?.answers;
  const listPolicy=activityType==='translation-practice'?translationPracticePolicy(body?.lessonSlug):null;
  const list=Boolean(listPolicy);
  const contentVersion=translationContentVersion(questions || [], list ? LIST_INSTRUCTIONS : TRANSLATION_INSTRUCTIONS);
  if (!bank || body?.revision !== bank.revision || !Array.isArray(questions) || !email || typeof body.password !== 'string' ||
      !Array.isArray(answers) || !answers.length || answers.length > 10 || (list && (answers.length!==1 || typeof body.answerAttemptId!=='string' || typeof body.answerToken!=='string' || !/^[a-zA-Z0-9-]{1,80}$/.test(body.answerToken))) ||
      new Set(answers.map(a => a?.questionId)).size !== answers.length ||
      answers.some(a => typeof a?.text !== 'string' || !a.text.trim() || a.text.length > 600 || !questions.some(q => q.id === a.questionId))) {
    return respond({ error: 'Use the current lesson translation exercises and answer every translation in 600 characters or fewer.' }, 400);
  }
  const key = (globalThis as any).Netlify?.env.get('OPENAI_API_KEY');
  if (!key && !list) return respond({ error: 'Translation checking is not configured yet. Your answers have been kept.' }, 503);
  const connection = getConnectionString();
  if (!connection) return respond({ error: 'Translation checking is temporarily unavailable.' }, 503);
  const client = createDatabaseClient(connection);
  let checkId: string | undefined;
  let failureCode='check-unavailable';
  try {
    await client.connect();
    const user=await authenticatedCourseUser(client,email,body.password);
    const userId=user?.id;
    if(!userId)return respond({error:'Sign in again to check translations.'},401);
    const policy=await readSitePolicy(client,user.course_id);
    if(!policy.translationEnabled)return respond({error:'AI translation checking is currently paused. Your answers have been kept.'},403);
    const policyVersion=(await client.query('SELECT version FROM public.course_site_settings WHERE course_id=$1',[user.course_id])).rows[0].version;
    const normalized = answers.map(a => ({ questionId: a.questionId, text: a.text.trim().normalize('NFC') })).sort((a,b) => a.questionId.localeCompare(b.questionId));
    if(list && !await verifyListAnswer(client,userId,user.course_id,normalized[0].questionId,normalized[0].text,body.answerToken,body.answerAttemptId,listPolicy!))return respond({error:'Your answer changed. Check the current text again.'},409);
    const deliver=async(id:string,results:any[])=>{
      if(!list)return respond({checkId:id,results});
      const version=await attachListReceipt(client,userId,user.course_id,normalized[0].questionId,normalized[0].text,body.answerToken,id,questions.findIndex(q=>q.id===normalized[0].questionId),body.answerAttemptId,listPolicy!);
      return version===null?respond({error:'Your answer changed. Check the current text again.'},409):respond({checkId:id,results,answerStateVersion:version,answerAttemptId:body.answerAttemptId});
    };
    const cached = await client.query(`SELECT id, results FROM public.translation_checks WHERE user_id = $1 AND activity_type = $2 AND revision = $3 AND answers = $4::jsonb AND policy_version=$5 AND course_id=$6 AND content_version=$7 AND status = 'complete' ORDER BY created_at DESC LIMIT 1`, [userId, activityType, bank.revision, JSON.stringify(normalized),policyVersion,user.course_id,contentVersion]);
    if (cached.rows.length) return await deliver(cached.rows[0].id,cached.rows[0].results);
    const quickRaw=list ? quickTranslation(questions.find(q=>q.id===normalized[0].questionId),normalized[0].text) : null;
    const quick=quickRaw ? {...quickRaw,feedback:quickRaw.passed?'Correct':quickRaw.breathingErrors.length?'Add or correct the rough breathing shown below.':quickRaw.feedback,...(!quickRaw.passed?{correctedTranslation:questions.find(q=>q.id===normalized[0].questionId)!.greek}:{})} : null;
    if(!quick && !key)return respond({error:'AI translation checking is not configured. Your answer has been kept.'},503);
    await client.query('BEGIN');
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))",['translation-budget-'+user.course_id]);
    const usage = await client.query(`SELECT
      COALESCE(sum(jsonb_array_length(answers)) FILTER (WHERE user_id = $1 AND created_at >= date_trunc('day', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'),0) AS user_checks,
      COALESCE(sum(reserved_usd),0) AS monthly_reserved
      FROM public.translation_checks WHERE course_id=$2 AND created_at >= date_trunc('month',now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC'`, [userId,user.course_id]);
    const reserve = quick ? 0 : normalized.length * 0.005;
    if (Number(usage.rows[0].user_checks) + normalized.length > policy.translationDailyLimit || (reserve>0 && Number(usage.rows[0].monthly_reserved) + reserve > policy.translationMonthlyLimit)) {
      await client.query('ROLLBACK');
      return respond({ error: 'The translation-checking limit has been reached. Your answers are still here; ask your instructor about further checks.' }, 429);
    }
    const inserted = await client.query(`INSERT INTO public.translation_checks (user_id, activity_type, revision, answers, reserved_usd,course_id,policy_version,content_version) VALUES ($1,$2,$3,$4::jsonb,$5,$6,$7,$8) RETURNING id`, [userId, activityType, bank.revision, JSON.stringify(normalized), reserve,user.course_id,policyVersion,contentVersion]);
    checkId = inserted.rows[0].id;
    if(quick)await client.query(`UPDATE public.translation_checks SET status='complete',results=$2::jsonb,model='answer-key',input_tokens=0,cached_input_tokens=0,cache_write_tokens=0,output_tokens=0,estimated_usd=0 WHERE id=$1`,[checkId,JSON.stringify([quick])]);
    await client.query('COMMIT');
    if(quick)return await deliver(checkId!,[quick]);
    const schema = { type: 'object', additionalProperties: false, required: ['results'], properties: {
      results: { type: 'array', items: { type: 'object', additionalProperties: false,
        required: ['questionId','meaningCorrect','feedback','correctedGreek'], properties: {
          questionId: { type: 'string' }, meaningCorrect: { type: 'boolean' }, feedback: { type: 'string' }, correctedGreek: { type: 'string' }
        } } }
    } };
    await client.query("UPDATE public.translation_checks SET model=$2, provider_started_at=now(), pricing_snapshot=$3::jsonb WHERE id=$1",[checkId,TRANSLATION_MODEL,JSON.stringify(TRANSLATION_PRICING)]);
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST', signal: AbortSignal.timeout(25000),
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: TRANSLATION_MODEL, store: false, reasoning:{effort:'none'}, service_tier:'default', max_output_tokens: list ? 700 : 3500,
        instructions: (list ? LIST_INSTRUCTIONS : TRANSLATION_INSTRUCTIONS) + '\nAdditional instructor guidelines (apply consistently with the rubric above):\n' + policy.translationGuidelines, input: JSON.stringify({ activity: activityType, exercises: normalized.map(a => {
          const q = questions.find(q => q.id === a.questionId)!;
          return { questionId: q.id, direction: q.direction, prompt: q.prompt, referenceGreek: q.greek, referenceEnglish: q.english, objective: q.objective, studentAnswer: a.text };
        }) }), text: { format: { type: 'json_schema', name: 'translation_checks', strict: true, schema } } })
    });
    await client.query('UPDATE public.translation_checks SET provider_http_status=$2, provider_request_id=$3 WHERE id=$1',[checkId,response.status,response.headers.get('x-request-id')]);
    if (!response.ok) {failureCode=`provider-${response.status}`;throw new Error(failureCode);}
    const data = await response.json();
    const providerUsage=tokenUsage(data);
    // Account for billed output even if later parsing or grading rejects it.
    await client.query(`UPDATE public.translation_checks SET provider_response_id=$2,
      input_tokens=$3,cached_input_tokens=$4,cache_write_tokens=$5,output_tokens=$6,estimated_usd=$7 WHERE id=$1`,
      [checkId,typeof data.id==='string'?data.id:null,providerUsage?.input??null,providerUsage?.cached??null,providerUsage?.written??null,providerUsage?.output??null,providerUsage?.estimatedUsd??null]);
    const text = data.output?.flatMap((o: any) => o.content || []).filter((c: any) => c.type === 'output_text').map((c: any) => c.text).join('');
    const evaluations = JSON.parse(text || '{}').results;
    if (data.status !== 'completed' || !Array.isArray(evaluations) || evaluations.length !== normalized.length ||
        new Set(evaluations.map(e => e.questionId)).size !== normalized.length ||
        normalized.some(a => !evaluations.some(e => e.questionId === a.questionId && typeof e.meaningCorrect === 'boolean' && typeof e.feedback === 'string' && typeof e.correctedGreek === 'string'))) {
      throw new Error('Invalid provider result');
    }
    const results = normalized.map(a => (list ? gradeListTranslation : gradeTranslation)(questions.find(q => q.id === a.questionId)!, a.text, evaluations.find(e => e.questionId === a.questionId), activityType === 'lesson-quiz'));
    await client.query("UPDATE public.translation_checks SET status = 'complete', results = $2::jsonb WHERE id = $1", [checkId, JSON.stringify(results)]);
    return await deliver(checkId!,results);
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    if (checkId) await client.query("UPDATE public.translation_checks SET status = 'failed', error_code=$2 WHERE id = $1", [checkId,failureCode]).catch(() => {});
    // Never log provider payloads, student answers, credentials, or environment values.
    console.error('Translation check failed:', error instanceof Error && /^provider-\d+$/.test(error.message) ? error.message : 'check unavailable');
    return respond({ error: activityType === 'lesson-quiz'
      ? 'Translation checking could not finish. Your answers have been kept. Please try again; no quiz score has been recorded.'
      : 'Translation checking could not finish. Your answer has been kept. Please try again.' }, 503);
  } finally { await client.end(); }
};
export const config = { path: '/api/translation-check', method: 'POST' };
