// Synchronize structured active lessons without rewriting historical SQL migrations.
import fs from 'node:fs';
let source=fs.readFileSync('lesson-data.js','utf8');
let count=0;
const readingOne=JSON.parse(fs.readFileSync('content/lesson-1-reading.json','utf8'));
const oneBlock=`  // BEGIN GENERATED LESSON 1 READING\n  LESSONS['lesson-1'].reading = ${JSON.stringify(readingOne,null,2)};\n  // END GENERATED LESSON 1 READING\n\n`;
const onePattern=/  \/\/ BEGIN GENERATED LESSON 1 READING[\s\S]*?  \/\/ END GENERATED LESSON 1 READING\n\n/;
if(onePattern.test(source))source=source.replace(onePattern,()=>oneBlock);
else source=source.replace('  window.xenophonLessonData = {',()=>oneBlock+'  window.xenophonLessonData = {');
for(let number=5;number<=48;number++){
 const path=`content/lessons/lesson-${number}.json`;
 if(!fs.existsSync(path))continue;
 const lesson=JSON.parse(fs.readFileSync(path,'utf8'));
 const pattern=new RegExp(`  // BEGIN GENERATED LESSON ${number}\\n[\\s\\S]*?  // END GENERATED LESSON ${number}`);
 const generated=`  // BEGIN GENERATED LESSON ${number}\n  LESSONS["lesson-${number}"] = ${JSON.stringify(lesson,null,2)};\n  // END GENERATED LESSON ${number}`;
 if(pattern.test(source))source=source.replace(pattern,()=>generated);
 else if(number===5 && source.includes('  // BEGIN GENERATED LESSON 6'))source=source.replace('  // BEGIN GENERATED LESSON 6',()=>generated+'\n\n  // BEGIN GENERATED LESSON 6');
 else throw Error(`Missing generated lesson boundary ${number}`);
 count++;
}
fs.writeFileSync('lesson-data.js',source);
console.log(`Synchronized ${count} structured lessons; no database or migration files written.`);
