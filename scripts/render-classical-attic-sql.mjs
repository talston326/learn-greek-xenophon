// Render a reviewed, snapshot-guarded plan. This script never opens a database.
import fs from 'node:fs';
const root=process.env.ATTIC_RELEASE_DIR || 'docs/reports/classical-attic-corrections-2026-12-10/release/attic-alternatives';
const rows=JSON.parse(fs.readFileSync(`${root}/database-row-plan.json`,'utf8'));
const allowed=['lesson_content_overrides','lesson_content_blocks','readings','reading_glosses','vocabulary_items'];
for(const r of rows)if(!allowed.includes(r.table)||!['id','lesson_id'].includes(r.key))throw Error('Unexpected mutation target');
const header=`-- REVIEW ONLY. No production writes have been performed.
-- Preserve IDs and learner records. Guard every changed row against its reviewed
-- before/after values; a concurrent content edit aborts this entire transaction.
-- Idempotent: a row already at its after value is left alone.
BEGIN;
SET LOCAL lock_timeout='5s';
CREATE OR REPLACE FUNCTION pg_temp.apply_attic_correction(tbl text, key_col text, row_id uuid, before_value jsonb, after_value jsonb)
RETURNS void LANGUAGE plpgsql AS $attic$
DECLARE actual jsonb; assignments text; changed_key text;
BEGIN
 IF tbl NOT IN ('lesson_content_overrides','lesson_content_blocks','readings','reading_glosses','vocabulary_items') OR key_col NOT IN ('id','lesson_id') THEN
  RAISE EXCEPTION 'Unexpected correction target';
 END IF;
 EXECUTE format('SELECT to_jsonb(t) FROM public.%I t WHERE %I=$1 FOR UPDATE',tbl,key_col) INTO actual USING row_id;
 IF actual IS NULL THEN RAISE EXCEPTION 'Missing correction row %/%',tbl,row_id; END IF;
 IF NOT EXISTS (SELECT 1 FROM jsonb_each(after_value) e WHERE actual->e.key IS DISTINCT FROM e.value) THEN RETURN; END IF;
 IF EXISTS (SELECT 1 FROM jsonb_each(before_value) e WHERE actual->e.key IS DISTINCT FROM e.value) THEN RAISE EXCEPTION 'Content drift: %/%. Review current data before release.',tbl,row_id; END IF;
 IF tbl='lesson_content_overrides' THEN
  INSERT INTO public.lesson_content_versions(lesson_id,content,version,note)
  VALUES(row_id,actual->'content',(actual->>'version')::integer,'Before reviewed Classical Attic corrections, 2026-12-10');
 END IF;
 assignments:='';
 FOR changed_key IN SELECT jsonb_object_keys(after_value) LOOP
  IF changed_key IN ('id','lesson_id','created_at') THEN RAISE EXCEPTION 'Stable identity cannot be changed'; END IF;
  assignments:=assignments || CASE WHEN assignments='' THEN '' ELSE ', ' END || format('%I=(jsonb_populate_record(NULL::public.%I,$2)).%I',changed_key,tbl,changed_key);
 END LOOP;
 IF tbl<>'readings' THEN assignments:=assignments || ', updated_at=now()'; END IF;
 EXECUTE format('UPDATE public.%I SET %s WHERE %I=$1',tbl,assignments,key_col) USING row_id,after_value;
END $attic$;
`;
const quote=v=>`$atticjson$${JSON.stringify(v)}$atticjson$::jsonb`;
const sql=header+rows.map(r=>`\n-- ${r.slug}: ${r.table}/${r.id}\nSELECT pg_temp.apply_attic_correction('${r.table}','${r.key}','${r.id}',${quote(r.before)},${quote(r.after)});\n`).join('')+'\nCOMMIT;\n';
fs.writeFileSync(`${root}/0051_reviewed_classical_attic_content.sql`,sql);
console.log(`Prepared guarded SQL for ${rows.length} content rows; no database connection made.`);
