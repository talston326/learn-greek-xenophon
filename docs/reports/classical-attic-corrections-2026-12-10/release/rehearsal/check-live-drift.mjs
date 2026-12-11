// Read-only requests to the public production site; no credentials or writes.
import fs from 'node:fs';import {createHash}from 'node:crypto';
const root='docs/reports/classical-attic-corrections-2026-12-10/release/rehearsal';const base='https://learn-greek-xenophon.netlify.app';const snapshot='/tmp/attic/live';
const sha=s=>createHash('sha256').update(s).digest('hex');
function canonical(v){if(Array.isArray(v))return v.map(canonical);if(v&&typeof v==='object')return Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])]));return v;}
const results=[];const nonce=Date.now();
async function get(path){const r=await fetch(`${base}/${path}${path.includes('?')?'&':'?'}attic_release_drift=${nonce}`,{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error(`HTTP ${r.status}: ${path}`);return r;}
for(const name of fs.readdirSync(snapshot).filter(n=>n.endsWith('.js'))){const before=fs.readFileSync(`${snapshot}/${name}`);const r=await get(name);const now=Buffer.from(await r.arrayBuffer());results.push({resource:name,type:'static',beforeSha256:sha(before),currentSha256:sha(now),same:sha(before)===sha(now),etag:r.headers.get('etag')});}
let next=1;async function worker(){while(next<=48){const n=next++;const name=`lesson-${n}.json`;const before=JSON.parse(fs.readFileSync(`${snapshot}/${name}`));const r=await get(`api/lesson-content?slug=lesson-${n}`);const now=await r.json();const a=sha(JSON.stringify(canonical(before))),b=sha(JSON.stringify(canonical(now)));results.push({resource:`lesson-${n}`,type:'public-api',beforeSha256:a,currentSha256:b,same:a===b,legacyOverrideVersion:now.legacyOverrideVersion});}}
await Promise.all([worker(),worker(),worker(),worker()]);
const report={base,checkedAt:new Date().toISOString(),method:'Read-only cache-revalidated GETs compared to original audit production snapshots',resources:results.length,changed:results.filter(r=>!r.same),results};
fs.writeFileSync(`${root}/production-live-drift.json`,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({resources:report.resources,changed:report.changed.map(r=>r.resource)}));
