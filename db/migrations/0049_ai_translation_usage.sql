-- Accounting only. No lesson content, questions, grades, or settings are changed.
BEGIN;
CREATE TABLE IF NOT EXISTS public.translation_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  course_id uuid REFERENCES public.courses(id),
  activity_type text NOT NULL, revision text NOT NULL, answers jsonb NOT NULL,
  results jsonb, status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','complete','failed')),
  reserved_usd numeric(12,6) NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now(),
  policy_version integer NOT NULL DEFAULT 0
);
ALTER TABLE public.translation_checks
  ADD COLUMN IF NOT EXISTS model text,
  ADD COLUMN IF NOT EXISTS provider_started_at timestamptz,
  ADD COLUMN IF NOT EXISTS provider_http_status integer,
  ADD COLUMN IF NOT EXISTS provider_request_id text,
  ADD COLUMN IF NOT EXISTS provider_response_id text,
  ADD COLUMN IF NOT EXISTS input_tokens bigint,
  ADD COLUMN IF NOT EXISTS cached_input_tokens bigint,
  ADD COLUMN IF NOT EXISTS cache_write_tokens bigint,
  ADD COLUMN IF NOT EXISTS output_tokens bigint,
  ADD COLUMN IF NOT EXISTS estimated_usd numeric(18,10),
  ADD COLUMN IF NOT EXISTS pricing_snapshot jsonb,
  ADD COLUMN IF NOT EXISTS error_code text;
CREATE INDEX IF NOT EXISTS translation_checks_course_time ON public.translation_checks(course_id,created_at);
COMMENT ON COLUMN public.translation_checks.estimated_usd IS 'Estimate from reported token usage and stored standard USD rates; not the OpenAI invoice. NULL means unknown or historical usage.';
COMMIT;
