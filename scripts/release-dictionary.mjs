import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import pg from 'pg';
import 'dotenv/config';
import {consolidateRows} from '../netlify/functions/_shared/dictionary-core.mjs';

const apply = process.argv.includes('--apply');
const data = JSON.parse(fs.readFileSync('content/dictionary/entries.json', 'utf8'));
const snapshot = JSON.parse(fs.readFileSync('content/dictionary/source-summary.json', 'utf8'));
const output = process.env.DICTIONARY_RELEASE_REPORT || '/tmp/dictionary-release.json';
const url = process.env.NETLIFY_DATABASE_URL || process.env.DATABASE_URL;
if (!url) throw Error('Set DATABASE_URL for the explicitly selected target database.');
if (data.length !== 713 || new Set(data.map(e => e.key)).size !== 713) throw Error('Expected all 713 distinct entries.');
const client = new pg.Client({connectionString: url});
await client.connect();
const hash = rows => crypto.createHash('sha256').update(JSON.stringify(rows)).digest('hex');
const report = {mode: apply ? 'apply' : 'review', entries: data.length, revision: data[0].revision, entryFileSha256: crypto.createHash('sha256').update(fs.readFileSync('content/dictionary/entries.json')).digest('hex'), targetHost: new URL(url).hostname};
try {
  await client.query('BEGIN');
  await client.query("SET LOCAL lock_timeout = '5s'");
  await client.query("SET LOCAL statement_timeout = '60s'");
  if (!apply) await client.query('SET TRANSACTION READ ONLY');
  const before = {};
  for (const table of ['vocabulary_items', 'lesson_vocabulary']) {
    const result = await client.query(`SELECT to_jsonb(t) AS item FROM public.${table} t ORDER BY to_jsonb(t)::text`);
    before[table] = {count: result.rows.length, hash: hash(result.rows)};
  }
  const rows = await client.query(`SELECT vi.id, to_jsonb(vi) AS item
    FROM public.vocabulary_items vi WHERE EXISTS (SELECT 1 FROM public.lesson_vocabulary lv WHERE lv.vocabulary_item_id=vi.id)`);
  const existing = consolidateRows(rows.rows.map(r => ({...r,source:'vocabulary',lessonRefs:[]})));
  if (JSON.stringify(existing.map(e=>e.key).sort()) !== JSON.stringify(data.map(e=>e.key).sort())) throw Error('Live dictionary keys differ from reviewed 713-entry coverage.');
  report.preservedBefore = before;
  if (apply) {
    await client.query(fs.readFileSync('db/migrations/0053_expanded_dictionary.sql','utf8'));
    const revisions = await client.query('SELECT DISTINCT revision FROM public.dictionary_entries');
    if (revisions.rows.some(r=>r.revision!==data[0].revision)) throw Error('Unreviewed existing dictionary revision; refusing to overwrite.');
    const payload = data.map(entry => {
      const lessonSlugs = snapshot.entries.find(e=>e.key===entry.key)?.lessonSlugs;
      if (!lessonSlugs?.length) throw Error('Missing lesson mapping: '+entry.key);
      return {entry_key:entry.key,lemma:entry.lemma,part_of_speech:entry.partOfSpeech,
        search_forms:entry.searchForms,search_meanings:entry.senses.map(s=>s.definition),
        lesson_slugs:lessonSlugs,content:entry,revision:entry.revision};
    });
    const imported = await client.query(`INSERT INTO public.dictionary_entries
      (entry_key,lemma,part_of_speech,search_forms,search_meanings,lesson_slugs,content,revision)
      SELECT entry_key,lemma,part_of_speech,search_forms,search_meanings,lesson_slugs,content,revision
      FROM jsonb_to_recordset($1::jsonb) AS incoming(entry_key text,lemma text,part_of_speech text,
        search_forms text[],search_meanings text[],lesson_slugs text[],content jsonb,revision text)
      ON CONFLICT(entry_key) DO UPDATE SET lemma=EXCLUDED.lemma,part_of_speech=EXCLUDED.part_of_speech,
        search_forms=EXCLUDED.search_forms,search_meanings=EXCLUDED.search_meanings,
        lesson_slugs=EXCLUDED.lesson_slugs,content=EXCLUDED.content,revision=EXCLUDED.revision,updated_at=now()
      WHERE dictionary_entries.content IS DISTINCT FROM EXCLUDED.content
        OR dictionary_entries.search_forms IS DISTINCT FROM EXCLUDED.search_forms
        OR dictionary_entries.search_meanings IS DISTINCT FROM EXCLUDED.search_meanings
        OR dictionary_entries.lesson_slugs IS DISTINCT FROM EXCLUDED.lesson_slugs`, [JSON.stringify(payload)]);
    report.changedEntries=imported.rowCount;
    const result = await client.query('SELECT entry_key, content FROM public.dictionary_entries ORDER BY entry_key');
    if (result.rows.length !== 713) throw Error('Unexpected seeded dictionary count.');
    for (const row of result.rows) {
      const expected=data.find(e=>e.key===row.entry_key);
      // PostgreSQL jsonb changes key order; compare semantic data.
      const stable = v => Array.isArray(v) ? v.map(stable) : v && typeof v==='object' ? Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])) : v;
      if (JSON.stringify(stable(row.content))!==JSON.stringify(stable(expected))) throw Error('Readback mismatch: '+row.entry_key);
    }
    for (const table of ['vocabulary_items','lesson_vocabulary']) {
      const result = await client.query(`SELECT to_jsonb(t) AS item FROM public.${table} t ORDER BY to_jsonb(t)::text`);
      if (hash(result.rows)!==before[table].hash) throw Error('Protected vocabulary changed: '+table);
    }
  }
  await client.query(apply ? 'COMMIT' : 'ROLLBACK');
  report.status='passed'; report.protectedVocabularyUnchanged=true;
  fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({status:report.status,mode:report.mode,entries:report.entries,protectedVocabularyUnchanged:true}));
} catch(error) { await client.query('ROLLBACK'); throw error; }
finally { await client.end(); }
