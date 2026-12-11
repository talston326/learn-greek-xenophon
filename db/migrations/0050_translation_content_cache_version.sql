-- REVIEW ONLY: apply before deploying translation-check.mts that uses this column.
-- Existing checks, receipts, attempts, completion revisions and grades are retained.
BEGIN;
ALTER TABLE public.translation_checks
  ADD COLUMN IF NOT EXISTS content_version text NOT NULL DEFAULT 'legacy';
COMMENT ON COLUMN public.translation_checks.content_version IS
  'SHA-256 of current private question bank and grading instructions; legacy checks remain historical records.';
COMMIT;
