import {createHash}from 'node:crypto';
import {assertHistoricalMigration}from './assert-historical-migration.mjs';
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';import {PGlite}from '@electric-sql/pglite';
import {translationContentVersion}from '../netlify/functions/_shared/translation-content-version.mts';
const root='docs/reports/classical-attic-corrections-2026-12-10';const release=process.env.ATTIC_RELEASE_DIR || `${root}/release/attic-alternatives`;const rows=JSON.parse(fs.readFileSync(`${release}/database-row-plan.json`));const sql=fs.readFileSync(`${release}/0051_reviewed_classical_attic_content.sql`,'utf8');const db=new PGlite();
await db.exec(`CREATE TABLE lesson_content_overrides(lesson_id uuid PRIMARY KEY,content jsonb,version integer,updated_at timestamptz DEFAULT now(),updated_by_user_id uuid);
CREATE TABLE lesson_content_versions(id serial PRIMARY KEY,lesson_id uuid,content jsonb,version integer,note text);
CREATE TABLE lesson_content_blocks(id uuid PRIMARY KEY,content jsonb,updated_at timestamptz DEFAULT now(),title text DEFAULT 'Preserved title');
CREATE TABLE readings(id uuid PRIMARY KEY,title text,greek_text text,translation text,notes_markdown text,source_citation text);
CREATE TABLE reading_glosses(id uuid PRIMARY KEY,greek text,english text,lemma text,display_form text,updated_at timestamptz DEFAULT now());
CREATE TABLE vocabulary_items(id uuid PRIMARY KEY,lemma text,display_form text,gloss text,dictionary_form text,principal_parts text[],part_of_speech text,definition text,updated_at timestamptz DEFAULT now());
CREATE TABLE translation_checks(id text PRIMARY KEY,status text,results jsonb);
INSERT INTO translation_checks VALUES('historical-check','complete','[{"passed":true}]');
CREATE TABLE learner_records(id text PRIMARY KEY,submissions jsonb,attempts jsonb,grades jsonb);
INSERT INTO learner_records VALUES('synthetic-learner','{"text":"original answer"}','[{"score":70}]','{"lesson-12":70}');`);
function stableFields(value,path=''){if(!value||typeof value!=='object')return [];return Object.entries(value).flatMap(([key,v])=>['id','revision','contentRevision','threshold','points','xp','required','requireAllAnswers','correct','translationRevision'].includes(key)?[[path+'/'+key,v]]:stableFields(v,path+'/'+key));}
for(const r of rows){assert.deepEqual(stableFields(r.before.content),stableFields(r.after.content),`Prepared database IDs and scoring metadata: ${r.table}/${r.slug}`);const v={[r.key]:r.id,...r.before};const keys=Object.keys(v);await db.query(`INSERT INTO ${r.table}(${keys.join(',')}) VALUES(${keys.map((_,i)=>'$'+(i+1)).join(',')})`,keys.map(k=>k==='content'?JSON.stringify(v[k]):v[k]));}
const learner=await db.query('SELECT * FROM learner_records');
await db.exec(fs.readFileSync('db/migrations/0050_translation_content_cache_version.sql','utf8'));
assert.deepEqual((await db.query('SELECT * FROM translation_checks')).rows,[{id:'historical-check',status:'complete',results:[{passed:true}],content_version:'legacy'}]);
await db.exec(sql);
for(const r of rows){const v=(await db.query(`SELECT * FROM ${r.table} WHERE ${r.key}=$1`,[r.id])).rows[0];for(const[k,w]of Object.entries(r.after))assert.deepEqual(v[k],w,`${r.table}/${r.slug}/${k}`);}
const archives=(await db.query('SELECT * FROM lesson_content_versions ORDER BY id')).rows;assert.equal(archives.length,rows.filter(r=>r.table==='lesson_content_overrides').length);
const afterFirst=await Promise.all(['lesson_content_overrides','lesson_content_blocks','readings','reading_glosses','vocabulary_items'].map(t=>db.query(`SELECT * FROM ${t} ORDER BY 1`)));
await db.exec(sql);const afterSecond=await Promise.all(['lesson_content_overrides','lesson_content_blocks','readings','reading_glosses','vocabulary_items'].map(t=>db.query(`SELECT * FROM ${t} ORDER BY 1`)));assert.deepEqual(afterSecond,afterFirst);assert.equal((await db.query('SELECT count(*)::int n FROM lesson_content_versions')).rows[0].n,rows.filter(r=>r.table==='lesson_content_overrides').length);assert.deepEqual(await db.query('SELECT * FROM learner_records'),learner);
// A conflicting published edit must abort the transaction before any corrections.
const first=rows[0];await db.query('UPDATE lesson_content_overrides SET content=content || $2::jsonb WHERE lesson_id=$1',[first.id,'{"concurrentEdit":"preserve me"}']);
await assert.rejects(db.exec(sql),/Content drift/);await db.exec('ROLLBACK');assert.equal((await db.query('SELECT content FROM lesson_content_overrides WHERE lesson_id=$1',[first.id])).rows[0].content.concurrentEdit,'preserve me');
// Content revisions do not change activity completion revisions.
const q=[{id:'stable',greek:'οἱ φίλοι ἀπεκρίναντο.'}];const h=translationContentVersion(q,'Attic rubric');assert.equal(h,translationContentVersion(q,'Attic rubric'));assert.notEqual(h,translationContentVersion([{...q[0],greek:'changed'}],'Attic rubric'));assert.notEqual(h,translationContentVersion(q,'changed rubric'));
const c={window:{}};vm.runInNewContext(fs.readFileSync('lesson-data.js','utf8'),c);const lessons=JSON.parse(JSON.stringify(c.window.xenophonLessonData.lessons));const contract=JSON.parse(fs.readFileSync(`${root}/release/assessment-contract.json`));let questionCount=0;
for(const[slug,activities]of Object.entries(contract))for(const[a,expected]of Object.entries(activities)){const v=lessons[slug].activities[a];const actual=Object.fromEntries(Object.keys(expected).filter(k=>!['questionIds','correctIndices'].includes(k)).map(k=>[k,v[k]]));actual.questionIds=(v.questions||[]).map(q=>q.id);actual.correctIndices=(v.questions||[]).map(q=>(q.choices||[]).flatMap((c,i)=>c.correct?[i]:[]));assert.deepEqual(actual,expected,`${slug}/${a}: stable assessment contract`);questionCount+=actual.questionIds.length;}
const privateContract=JSON.parse(fs.readFileSync(`${root}/release/private-assessment-contract.json`));
function shape(v){if(Array.isArray(v))return v.map(shape);if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).filter(([k])=>['id','revision','lessons','activities','questions','direction','type','topic'].includes(k)).map(([k,t])=>[k,shape(t)]));return v;}
for(const file of['content/grammar-translations.json','content/lesson-1-translations.json'])assert.deepEqual(shape(JSON.parse(fs.readFileSync(file))),privateContract[file],`Stable private assessment contract: ${file}`);
const rubric=fs.readFileSync('netlify/functions/_shared/translation-rubric.mts','utf8');assert.equal(createHash('sha256').update(rubric.slice(rubric.indexOf('export function greekTokens'))).digest('hex'),privateContract.scoringImplementationSha256,'Accent tolerance and scoring implementation unchanged');
for(const entry of JSON.parse(fs.readFileSync(`${root}/baseline-manifest.json`)).filter(r=>r.path.startsWith('db/migrations/')))assertHistoricalMigration(entry.path);
const data=JSON.parse(fs.readFileSync('content/apology/reader-sections.json'));let tokens=0;
for(const section of data){for(const[i,w]of section.words.entries()){assert.ok(w[1]&&w[2]&&w[3]&&w[4]);assert.ok(w[4].startsWith('Study phrase:'));for(const link of w[5])assert.ok(Number.isInteger(link)&&link>=1&&link<=section.words.length&&link!==i+1);tokens++;}}

const report={status:'passed',contentRows:rows.length,archivedOverrideVersions:archives.length,stableAssessmentQuestions:questionCount,apologyContinuationTokens:tokens,checks:['guarded local migration','idempotence','concurrent edit refusal','learner fixture preservation','cache content/rubric invalidation','stable question IDs, key positions and scoring metadata','stable private-bank IDs and revisions','unchanged scoring functions','49 historical migrations unchanged','prepared database IDs, keys and scoring metadata unchanged','Apology annotation/link bounds']};fs.writeFileSync(`${release}/regression-results.json`,JSON.stringify(report,null,2)+'\n');console.log(report);await db.close();
