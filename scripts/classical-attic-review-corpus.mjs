// Read-only extraction for human/contextual review. This does not mark items reviewed.
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
const out='docs/reports/classical-attic-corrections-2026-12-10';
const context={window:{}};
vm.runInNewContext(fs.readFileSync('lesson-data.js','utf8'),context);
const lessons=context.window.xenophonLessonData.lessons;
const units=new Map();
function canonical(value){
 if(Array.isArray(value))return value.map(canonical);
 if(value && typeof value==='object')return Object.fromEntries(Object.keys(value).filter(k=>!['id','revision','contentRevision'].includes(k)).sort().map(k=>[k,canonical(value[k])]));
 return value;
}
function add(kind,lesson,path,payload){
 const content=canonical(payload);
 if(content.choices)content.choices.sort((a,b)=>String(a.text).localeCompare(String(b.text),'el'));
 const hash=crypto.createHash('sha256').update(JSON.stringify({kind,content})).digest('hex');
 if(!units.has(hash))units.set(hash,{hash,kind,occurrences:[],content,status:'Pending contextual review'});
 units.get(hash).occurrences.push({lesson,path,id:payload.id||null});
}
for(const [slug,lesson] of Object.entries(lessons)){
 for(const [key,activity] of Object.entries(lesson.activities||{})){
  for(const [i,q] of (activity.questions||[]).entries())add('assessment',slug,`activities/${key}/questions/${i}`,q);
  for(const [i,q] of (activity.cards||[]).entries())add('flashcard',slug,`activities/${key}/cards/${i}`,q);
 }
 for(const [i,p] of (lesson.reading?.paragraphs||[]).entries())
  for(const [j,g] of (p.gloss||[]).entries())add('reading-gloss',slug,`reading/paragraphs/${i}/gloss/${j}`,{...g,paragraph:p.greek});
}
for(const file of ['content/lesson-1-exercises.json','content/lesson-1-translations.json','content/grammar-translations.json','content/module-1-review.json']){
 function visit(value,path=''){
  if(!value||typeof value!=='object')return;
  if(value.prompt&&(value.choices||value.type==='translation'||value.direction))add('supplemental-assessment',file,path,value);
  for(const [k,v]of Object.entries(value))visit(v,`${path}/${k}`);
 }
 visit(JSON.parse(fs.readFileSync(file,'utf8')));
}
const result=[...units.values()];
fs.writeFileSync(`${out}/review-corpus.json`,JSON.stringify(result,null,2)+'\n');
const counts=Object.fromEntries([...new Set(result.map(x=>x.kind))].map(kind=>[kind,{unique:result.filter(x=>x.kind===kind).length,occurrences:result.filter(x=>x.kind===kind).reduce((s,x)=>s+x.occurrences.length,0)}]));
console.log(counts);
