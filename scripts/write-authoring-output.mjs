import fs from 'node:fs';

// Authoring may regenerate current data, but applied SQL remains an archive.
// Prepare a new, separately reviewed migration for publication corrections.
export function writeAuthoringOutput(path, value) {
  const name=String(path).replaceAll('\\','/');
  if(name.includes('db/migrations/') && fs.existsSync(path)) return false;
  fs.writeFileSync(path,value);
  return true;
}
