-- Expanded lexical content is independent of lesson vocabulary and learner data.
-- Existing vocabulary IDs, course glosses, lessons, attempts and grades are untouched.
CREATE TABLE IF NOT EXISTS public.dictionary_entries (
  entry_key text PRIMARY KEY CHECK (length(btrim(entry_key)) > 0),
  lemma text NOT NULL,
  part_of_speech text NOT NULL,
  search_forms text[] NOT NULL DEFAULT '{}',
  search_meanings text[] NOT NULL DEFAULT '{}',
  lesson_slugs text[] NOT NULL DEFAULT '{}',
  content jsonb NOT NULL CHECK (jsonb_typeof(content) = 'object'),
  revision text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (content->>'key' = entry_key),
  CHECK (content->>'lemma' = lemma),
  CHECK (content->>'partOfSpeech' = part_of_speech)
);
COMMENT ON TABLE public.dictionary_entries IS
  'Source-backed full dictionary entries keyed to the existing consolidated vocabulary; no learner records.';
