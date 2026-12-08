// Standard, global processing. Snapshot rates with each receipt so old estimates
// do not change when a future model or price is introduced.
export const TRANSLATION_MODEL='gpt-6-luna';
export const TRANSLATION_PRICING={currency:'USD',perMillion:{input:0.10,cachedInput:0.01,cacheWrite:0.125,output:0.50},
  verifiedOn:'2026-12-06',source:'https://developers.openai.com/api/docs/models/gpt-6-luna'};

export function tokenUsage(data:any) {
  const usage=data?.usage;
  const input=usage?.input_tokens, output=usage?.output_tokens;
  const cached=usage?.input_tokens_details?.cached_tokens ?? 0;
  const written=usage?.input_tokens_details?.cache_write_tokens ?? 0;
  if(![input,output,cached,written].every(n=>Number.isSafeInteger(n)&&n>=0) || cached+written>input)return null;
  const rates=TRANSLATION_PRICING.perMillion;
  const estimatedUsd=((input-cached-written)*rates.input+cached*rates.cachedInput+written*rates.cacheWrite+output*rates.output)/1e6;
  return {input,output,cached,written,estimatedUsd};
}

export function reportRange(from:unknown,to:unknown) {
  const date=(value:unknown)=>{
    if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))throw new Error('Choose valid start and end dates.');
    const d=new Date(value+'T00:00:00Z');
    if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==value)throw new Error('Choose valid start and end dates.');
    return d;
  };
  const start=date(from), end=date(to);
  if(end<start||end.getTime()-start.getTime()>365*86400000)throw new Error('Choose a date range of at most 366 days.');
  end.setUTCDate(end.getUTCDate()+1);
  return {start:start.toISOString(),end:end.toISOString()};
}

export const USAGE_AGGREGATES=`count(*)::int AS requests,
  count(*) FILTER (WHERE provider_started_at IS NOT NULL)::int AS ai_requests,
  count(*) FILTER (WHERE model='answer-key')::int AS answer_key_checks,
  COALESCE(sum(jsonb_array_length(answers)),0)::int AS sentences,
  count(*) FILTER (WHERE status='complete')::int AS completed,
  count(*) FILTER (WHERE status='failed')::int AS failed,
  count(*) FILTER (WHERE status='pending')::int AS pending,
  count(*) FILTER (WHERE estimated_usd IS NULL)::int AS unpriced,
  COALESCE(sum(input_tokens),0)::bigint AS input_tokens,
  COALESCE(sum(cached_input_tokens),0)::bigint AS cached_input_tokens,
  COALESCE(sum(cache_write_tokens),0)::bigint AS cache_write_tokens,
  COALESCE(sum(output_tokens),0)::bigint AS output_tokens,
  COALESCE(sum(estimated_usd),0)::numeric AS estimated_usd,
  COALESCE(sum(reserved_usd),0)::numeric AS reserved_usd`;
