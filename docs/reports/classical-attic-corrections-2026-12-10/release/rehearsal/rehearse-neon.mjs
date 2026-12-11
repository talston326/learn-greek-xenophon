// Explicitly authorized isolated-branch rehearsal. Never uses a workspace .env.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawn} from 'node:child_process';
import pg from 'pg';
const dir='docs/reports/classical-attic-corrections-2026-12-10/release/rehearsal';
const read=p=>fs.readFileSync(p,'utf8'),save=(name,v)=>fs.writeFileSync(`${dir}/${name}`,JSON.stringify(v,null,2)+'\n');
const branch=JSON.parse(read(`${dir}/branch.json`)),compute=JSON.parse(read(`${dir}/compute.json`));
assert.equal(branch.id,'br-crimson-voice-ammhjr7z');assert.equal(branch.parent_id,'br-hidden-bird-amzomz4b');assert.equal(branch.default,false);assert.equal(branch.primary,false);
assert.equal(compute.branchId,branch.id);assert.equal(compute.type,'read_write');
const credential='/private/tmp/attic-neon-rehearsal-connection';const connection=read(credential);const url=new URL(connection);
assert.equal(url.hostname,compute.host);assert.ok(!url.hostname.includes('-pooler'));assert.equal(url.pathname,'/neondb');
const client=new pg.Client({connectionString:connection,application_name:'attic-isolated-migration-rehearsal',statement_timeout:120000});
const rows=JSON.parse(read(`${dir}/../database-row-plan.json`));const driftSql=read(`${dir}/content-drift.sql`);
const sql50=read('db/migrations/0050_translation_content_cache_version.sql'),sql51=read(`${dir}/../0051_reviewed_classical_attic_content.sql`);
const integrity=JSON.parse(read(`${dir}/patch-integrity.json`));const hash=s=>createHash('sha256').update(s).digest('hex');assert.equal(hash(sql50),integrity.sql0050Sha256);assert.equal(hash(sql51),integrity.sql0051Sha256);
const report={branchId:branch.id,parentBranchId:branch.parent_id,endpointId:compute.id,database:'neondb',startedAt:new Date().toISOString(),productionWrites:0,migrations:[],status:'running'};
const ident=s=>'"'+s.replaceAll('"','""')+'"';const str=s=>"'"+s.replaceAll("'","''")+"'";
let tables=[];
async function fingerprint(table,{projection=false,ids}={}){
 let expr=table==='translation_checks'?"to_jsonb(t)-'content_version'":'to_jsonb(t)';
 if(projection){const targets=rows.filter(r=>r.table===table);if(targets.length)expr='CASE '+targets.map(r=>`WHEN t.${ident(r.key)}=${str(r.id)}::uuid THEN to_jsonb(t)-ARRAY[${[...Object.keys(r.after),...(table==='readings'?[]:['updated_at'])].map(str).join(',')}]::text[]`).join(' ')+` ELSE ${expr} END`;}
 const where=ids?' WHERE t.id=ANY($1::uuid[])':'';
 return (await client.query(`SELECT count(*)::int AS count,md5(coalesce(string_agg(md5((${expr})::text),'' ORDER BY md5((${expr})::text)),'')) AS fingerprint FROM public.${ident(table)} t${where}`,ids?[ids]:[])).rows[0];
}
async function snapshot(projection=false){const result={};for(const table of tables)result[table]=await fingerprint(table,{projection});return result;}
async function drift(state){const result=(await client.query(driftSql)).rows;assert.equal(result.length,96);assert.ok(result.every(r=>r.state===state),`Every target row must be ${state}`);return result;}
try{
 await client.connect();assert.equal((await client.query('SELECT current_database() AS name')).rows[0].name,'neondb');
 report.serverVersion=(await client.query("SHOW server_version")).rows[0].server_version;
 tables=(await client.query("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename")).rows.map(r=>r.tablename);
 assert.equal((await client.query("SELECT count(*)::int n FROM information_schema.columns WHERE table_schema='public' AND table_name='translation_checks' AND column_name='content_version'")).rows[0].n,0);
 const beforeDrift=await drift('before');save('branch-content-before.json',beforeDrift);
 const before=await snapshot(),beforeStable=await snapshot(true);save('database-fingerprints-before.json',before);save('stable-projections-before.json',beforeStable);
 const oldArchiveIds=(await client.query('SELECT id FROM public.lesson_content_versions')).rows.map(r=>r.id);const oldArchive=await fingerprint('lesson_content_versions',{ids:oldArchiveIds});
 console.log(`Branch pinned to ${branch.id}; captured ${tables.length} table fingerprints before writes.`);
 for(const [name,sql]of[['0050',sql50],['0051',sql51]]){const started=Date.now();await client.query(sql);report.migrations.push({name,status:'applied',sha256:hash(sql),durationMs:Date.now()-started});console.log(`Applied ${name} only on isolated branch.`);}
 const afterDrift=await drift('after');save('branch-content-after.json',afterDrift);
 const after=await snapshot(),afterStable=await snapshot(true);save('database-fingerprints-after.json',after);save('stable-projections-after.json',afterStable);
 for(const table of tables){if(table==='lesson_content_versions')continue;assert.deepEqual(afterStable[table],beforeStable[table],`Unchanged rows/fields and learner data: ${table}`);}
 assert.deepEqual(await fingerprint('lesson_content_versions',{ids:oldArchiveIds}),oldArchive,'Every existing archived version remains unchanged');
 assert.equal(after.lesson_content_versions.count-before.lesson_content_versions.count,26);
 const expected=beforeDrift.filter(r=>r.table_name==='lesson_content_overrides');const vals=expected.map(r=>`(${str(r.id)}::uuid,${str(r.before_hash)})`).join(',');
 const archived=(await client.query(`SELECT count(*)::int AS count FROM public.lesson_content_versions v JOIN (VALUES ${vals}) e(lesson_id,expected_hash) USING(lesson_id) WHERE NOT(v.id=ANY($1::uuid[])) AND md5(jsonb_build_object('content',v.content,'version',v.version)::text)=e.expected_hash`,[oldArchiveIds])).rows[0].count;assert.equal(archived,26);
 const schema=(await client.query("SELECT data_type,is_nullable,column_default,col_description('public.translation_checks'::regclass,ordinal_position) AS comment FROM information_schema.columns WHERE table_schema='public' AND table_name='translation_checks' AND column_name='content_version'")).rows[0];assert.equal(schema.data_type,'text');assert.equal(schema.is_nullable,'NO');assert.equal(schema.column_default,"'legacy'::text");
 assert.equal((await client.query("SELECT count(*)::int n FROM public.translation_checks WHERE content_version IS DISTINCT FROM 'legacy'")).rows[0].n,0);
 report.contentRowsVerified=afterDrift.length;report.archivedVersionsVerified=archived;report.schema=schema;report.unchangedTableProjections=tables.length-1;report.preservedLearnerTables=['exercise_attempts','flashcard_reviews','lesson_progress','student_lesson_test_grades','student_progress','translation_checks','user_reading_translations','user_achievements'];
 console.log('All 96 after-values, 26 archived snapshots and learner/unrelated table fingerprints match.');
 await client.query(sql50);await client.query(sql51);assert.deepEqual(await snapshot(),after,'Both migrations are idempotent, including timestamps and archived versions');report.idempotence='passed';
 // Earlier changes and a final-row conflict are uncommitted test fixtures; the
 // expected migration error and ROLLBACK must restore the entire branch snapshot.
 const first=rows[0],last=rows.at(-1);assert.equal(first.table,'lesson_content_overrides');assert.equal(last.table,'vocabulary_items');
 await client.query('BEGIN');await client.query('UPDATE public.lesson_content_overrides SET content=$2::jsonb,version=$3 WHERE lesson_id=$1',[first.id,JSON.stringify(first.before.content),first.before.version]);
 await client.query("UPDATE public.vocabulary_items SET lemma=lemma||' [isolated conflict fixture]' WHERE id=$1",[last.id]);
 let conflict;try{await client.query(sql51);}catch(error){conflict=error;}finally{await client.query('ROLLBACK');}
 assert.ok(conflict&&/^Content drift:/.test(conflict.message),'Guard must refuse the conflicting last row');assert.deepEqual(await snapshot(),after,'All earlier updates/archive insertions roll back atomically');report.atomicConflictRefusal={status:'passed',sqlState:conflict.code,message:conflict.message};
 save('migration-results.json',report);console.log('Repeat application and late-conflict atomic rollback checks passed.');
 // The legacy integration test creates and cleans up ONLY its synthetic rows on
 // this pinned branch; all known connection overrides point to this endpoint.
 const env={...process.env,DATABASE_URL:connection,NETLIFY_DATABASE_URL:connection,DATABASE_URL_UNPOOLED:connection,DOTENV_CONFIG_PATH:'/private/tmp/attic-no-workspace-env'};delete env.OPENAI_API_KEY;
 const test=await new Promise(resolve=>{const p=spawn(process.execPath,['--experimental-strip-types','scripts/verify-reading-translation.mjs'],{env,stdio:['ignore','pipe','pipe']});let output='';p.stdout.on('data',d=>output+=d);p.stderr.on('data',d=>output+=d);p.on('error',e=>resolve({exitCode:1,output:e.message}));p.on('close',exitCode=>resolve({exitCode,output}));});
 test.output=test.output.replaceAll(connection,'[isolated branch credential redacted]');save('reading-translation-integration.json',test);report.readingTranslationIntegration={exitCode:test.exitCode,status:test.exitCode===0?'passed':'failed'};
 assert.deepEqual(await snapshot(),after,'Synthetic API test rows cleaned up; existing learner/content rows unchanged');report.integrationCleanup='passed';assert.equal(test.exitCode,0,'Reading translation integration test must pass on the isolated branch');
 report.status='passed';report.finishedAt=new Date().toISOString();save('migration-results.json',report);console.log('Isolated branch rehearsal and database-dependent API test passed; existing records unchanged.');
}catch(error){report.status='failed';report.failure={code:error.code||null,message:String(error.message).replaceAll(connection,'[isolated branch credential redacted]')};report.finishedAt=new Date().toISOString();save('migration-results.json',report);console.error(report.failure);process.exitCode=1;}finally{await client.end().catch(()=>{});if(fs.existsSync(credential))fs.unlinkSync(credential);}
