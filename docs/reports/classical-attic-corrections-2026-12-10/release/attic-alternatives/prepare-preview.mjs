import fs from 'node:fs';import assert from 'node:assert/strict';
const root=process.cwd(),out='docs/reports/classical-attic-corrections-2026-12-10/release/attic-alternatives';
const {withLessonAI,publicActivities}=await import(root+'/netlify/functions/_shared/lesson-translations.mts');
const old=JSON.parse(fs.readFileSync('docs/reports/classical-attic-corrections-2026-12-10/release/rehearsal/branch-public-content.json'));const delta=JSON.parse(fs.readFileSync(`${out}/source-content-changes.json`));const vocabulary=JSON.parse(fs.readFileSync('content/vocabulary/reconciled.json'));
for(const d of delta){let parent=old[d.slug];for(const k of d.path.slice(0,-1))parent=parent[k];const key=d.path.at(-1);assert.deepEqual(parent[key],d.before,`${d.slug}/${d.path.join('/')}: prior actual API content matches source baseline`);parent[key]=d.after;}
for(const[slug,l]of Object.entries(old)){l.vocabulary=vocabulary[Number(slug.split('-')[1])];l.activities=publicActivities(withLessonAI(slug,l.activities,true));}
fs.writeFileSync(`${out}/preview-content.json`,JSON.stringify(old));
fs.writeFileSync(`${out}/preview-provenance.json`,JSON.stringify({source:'Previous actual Neon branch API responses plus all 36 reviewed source leaf changes, regenerated vocabulary and current private-bank public projection',fixtureType:'offline revised-release simulation; no fresh branch or production read/write',lessons:Object.keys(old).length,sourceChanges:delta.length,metadata:'Prior canonical lesson metadata/defaults retained',privateModelsExposed:false},null,2)+'\n');
console.log('Prepared 48 offline API fixtures, preserving canonical metadata and stripping private models.');
