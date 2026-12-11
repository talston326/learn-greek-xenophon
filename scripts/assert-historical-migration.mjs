import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

// Old publication payloads are immutable history. Corrected current sources are
// checked against their assembled fallback by the lesson tests, and the new
// guarded SQL is exercised separately by verify-classical-attic-release.mjs.
export function assertHistoricalMigration(path) {
  const baseline=JSON.parse(fs.readFileSync(new URL('../docs/reports/classical-attic-corrections-2026-12-10/baseline-manifest.json',import.meta.url)));
  const entry=baseline.find(r=>r.path===path);
  assert.ok(entry,`Missing historical migration baseline: ${path}`);
  const bytes=fs.readFileSync(new URL('../'+path,import.meta.url));
  assert.equal(createHash('sha256').update(bytes).digest('hex'),entry.sha256,`Historical migration changed: ${path}`);
}
