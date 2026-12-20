-- Optimize foreign-key lookups and remove an exact duplicate index.

CREATE INDEX test_version_questions_source_question_id_idx
ON public.test_version_questions(source_question_id);

CREATE INDEX test_versions_created_by_idx
ON public.test_versions(created_by);

-- The unique constraint already provides this exact index.
DROP INDEX public.test_version_questions_version_position_idx;