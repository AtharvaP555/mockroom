-- Keep test-version metadata consistent with parent tests.

ALTER TABLE public.test_versions
ADD CONSTRAINT test_versions_title_check
CHECK (char_length(btrim(title)) BETWEEN 1 AND 200);

ALTER TABLE public.test_versions
ADD CONSTRAINT test_versions_instructions_check
CHECK (jsonb_typeof(instructions) IN ('object', 'array'));