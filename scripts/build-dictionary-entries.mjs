import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import {execFileSync} from 'node:child_process';
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'xenophon-dictionary-'));
try {
  const context={window:{}};vm.runInNewContext(fs.readFileSync('lesson-data.js','utf8'),context);
  const lessons=context.window.xenophonLessonData.lessons;
  const target=path.join(temp,'lesson-context.json');
  fs.writeFileSync(target,JSON.stringify(Object.fromEntries(Object.entries(lessons).map(([key,lesson])=>[key,{reading:lesson.reading,vocabulary:lesson.vocabulary}]))));
  execFileSync('python3',['scripts/build-dictionary-entries.py','content/dictionary','content/dictionary',target],{stdio:'inherit'});
} finally {fs.rmSync(temp,{recursive:true,force:true});}
