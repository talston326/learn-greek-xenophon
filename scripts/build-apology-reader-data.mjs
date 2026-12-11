import fs from 'node:fs';
const sections=JSON.parse(fs.readFileSync('content/apology/reader-sections.json','utf8'));
if(sections.length!==33 || sections.some((s,i)=>s.number!==i+2))throw Error('Expected Apology §§2–34');
const header=`/* Xenophon, Apology §§2–34. Greek: Marchant (1921) via Open Greek Corpus, CC BY-SA 4.0.
   Original morphology: Open Greek Corpus (GLAUx/Dilemma), CC BY-SA 4.0.
   Contextual annotations: course review; see docs/reports/classical-attic-corrections-2026-12-10.
   English §§11–34: O. J. Todd (1923), public domain, via Perseus.
   Authoritative annotation source: content/apology/reader-sections.json.
   Word-reference numbers are one-based within a section. */\n`;
fs.writeFileSync('apology-reader-data.js',header+'window.apologyContinuation = '+JSON.stringify(sections)+';\n');
console.log('Generated Apology continuation; ancient surface tokens preserved by regression checks.');
