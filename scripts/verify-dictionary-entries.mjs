import fs from 'node:fs';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {gunzipSync} from 'node:zlib';
import {normalizeGreek} from '../netlify/functions/_shared/dictionary-core.mjs';

const entries=JSON.parse(fs.readFileSync('content/dictionary/entries.json','utf8'));
execFileSync(process.execPath,['--check','dictionary.js']);
const summary=JSON.parse(fs.readFileSync('content/dictionary/source-summary.json','utf8'));
const sourceRecords=JSON.parse(gunzipSync(fs.readFileSync('content/dictionary/source-records.json.gz')));
const editorial=JSON.parse(fs.readFileSync('content/dictionary/editorial-overrides.json','utf8'));
assert.equal(entries.length,713);assert.equal(new Set(entries.map(e=>e.key)).size,713);
assert.deepEqual(entries.map(e=>e.key).sort(),summary.entries.map(e=>e.key).sort());
const parts=new Set(['noun','proper noun','verb','adjective','adverb','pronoun','preposition','conjunction','numeral','particle','determiner']);
for(const e of entries){
  assert.equal(e.key,normalizeGreek(e.key).toLocaleLowerCase('el-GR'));
  assert.ok(parts.has(e.partOfSpeech),e.lemma+' part of speech');
  assert.ok(e.citation && e.courseMeaning && e.senses.length && e.grammar.length && e.etymology.length && e.sources.length,e.lemma+' full entry');
  assert.ok(e.etymology.every(t=>t.length>15),e.lemma+' etymology');
  if(!editorial.etymology[e.lemma])for(const source of sourceRecords[e.key].records){
    if(source.etymology_text)assert.ok(e.etymology.some(t=>t.startsWith(source.etymology_text.normalize('NFC'))),e.lemma+' source etymology and reconstructed vowel lengths preserved');
  }
  assert.ok(e.senses.every(s=>s.definition),e.lemma+' definitions');
  assert.ok(e.coverage.lexicalReference,e.lemma+' reference coverage');
  assert.equal(e.principalParts.length,e.partOfSpeech==='verb'?6:0,e.lemma+' principal-part slots');
  if(e.partOfSpeech==='verb')assert.ok(e.principalParts[0].form,e.lemma+' present');
  for(const ex of e.examples){assert.ok(ex.greek && ex.english && ex.sourceNote && ex.lessonSlug,e.lemma+' contextual example');}
}
const get=key=>entries.find(e=>e.key===key);
assert.match(get('ἀναφέρω').etymology.join(' '),/φέρω/);
assert.equal(get('ἀναφέρω').principalParts[1].form,'ἀνοίσω');
assert.equal(get('ἀποκρίνομαι').principalParts[2].form,'ἀπεκρινάμην');
assert.equal(get('ὑλακτεῖ').principalParts[2].form,null);
for(const key of ['βλέπω','βλέπει'])for(const i of [3,4,5])assert.equal(get(key).principalParts[i].form,null,'Preserve the reviewed Classical βλέπω restriction');
assert.notEqual(get('τις').key,get('τίς').key);
assert.notEqual(normalizeGreek('σῴζω'),normalizeGreek('σώζω'));
assert.notEqual(normalizeGreek('αϊ'),normalizeGreek('αι'));
console.log('All 713 full-entry records validated; 213 verb paradigms have six labeled slots.');

if(process.env.DICTIONARY_VERIFY_API==='1'){
  const {default:handler}=await import('../netlify/functions/dictionary.mts');
  const response=await handler(new Request('https://dictionary.test/api/dictionary'));
  assert.equal(response.status,200);const list=await response.json();
  assert.equal(list.entries.length,713);assert.equal(list.source.fullEntries,713);
  assert.ok(list.entries.every(e=>e.hasFullEntry));
  const output=process.env.DICTIONARY_API_FIXTURE||'/tmp/dictionary-api-fixture.json';
  fs.writeFileSync(output,JSON.stringify({list,entries:Object.fromEntries(entries.map(e=>[e.key,{...e,lessons:list.entries.find(row=>row.key===e.key).lessons}]))}));
  const queue=[...entries];let checked=0;
  await Promise.all(Array.from({length:6},async()=>{while(queue.length){const expected=queue.shift();const res=await handler(new Request('https://dictionary.test/api/dictionary?entry='+encodeURIComponent(expected.key)));assert.equal(res.status,200,expected.key);const actual=(await res.json()).entry;const {lessons,...content}=actual;assert.deepEqual(content,expected,expected.key);assert.ok(lessons.length);checked++;if(checked%100===0)console.log('Verified full-entry API readback:',checked);}}));
  const nfd=await handler(new Request('https://dictionary.test/api/dictionary?entry='+encodeURIComponent('ἀναφέρω'.normalize('NFD'))));assert.equal(nfd.status,200);
  const bad=await handler(new Request('https://dictionary.test/api/dictionary?entry=missing'));assert.equal(bad.status,404);
  const empty=await handler(new Request('https://dictionary.test/api/dictionary?entry='));assert.equal(empty.status,400);
  const post=await handler(new Request('https://dictionary.test/api/dictionary',{method:'POST'}));assert.equal(post.status,405);
  console.log('All 713 API detail responses, exact identities, NFD lookup, missing/empty entries and GET-only policy passed.');
}
