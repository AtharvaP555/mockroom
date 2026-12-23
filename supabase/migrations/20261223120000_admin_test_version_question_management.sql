-- ============================================================
-- Mockroom: Test Version Question Management
-- Adds safe question removal and reordering for draft versions.
-- Published versions remain immutable.
-- ============================================================


-- ------------------------------------------------------------
-- 1. Remove a question from a draft version
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.admin_remove_question_from_test_version(
    p_test_version_id uuid,
    p_question_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_test_id uuid;
    v_test_status text;
    v_published_at timestamptz;
    v_deleted_count integer;
    v_offset integer;
BEGIN
    IF auth.uid() IS NULL
       OR public.get_my_role() IS DISTINCT FROM 'admin' THEN
        RAISE EXCEPTION 'Admin access required.';
    END IF;

    -- Determine the parent test.
    SELECT tv.test_id
    INTO v_test_id
    FROM public.test_versions tv
    WHERE tv.id = p_test_version_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Test version not found.';
    END IF;

    -- Lock parent first, following publication lock ordering.
    SELECT t.status
    INTO v_test_status
    FROM public.tests t
    WHERE t.id = v_test_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Parent test not found.';
    END IF;

    IF v_test_status = 'archived' THEN
        RAISE EXCEPTION 'Archived tests cannot be modified.';
    END IF;

    -- Lock and validate the selected version.
    SELECT tv.published_at
    INTO v_published_at
    FROM public.test_versions tv
    WHERE tv.id = p_test_version_id
      AND tv.test_id = v_test_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Test version not found.';
    END IF;

    IF v_published_at IS NOT NULL THEN
        RAISE EXCEPTION
            'Questions in published test versions cannot be modified.';
    END IF;

    -- Delete the question snapshot.
    -- Its protected answer is automatically deleted through
    -- the existing ON DELETE CASCADE foreign key.
    DELETE FROM public.test_version_questions
    WHERE id = p_question_id
      AND test_version_id = p_test_version_id;

    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;

    IF v_deleted_count = 0 THEN
        RAISE EXCEPTION 'Question snapshot not found in this version.';
    END IF;

    -- Move remaining positions to a temporary non-conflicting range.
    SELECT COALESCE(MAX(q.position), 0) + 1
    INTO v_offset
    FROM public.test_version_questions q
    WHERE q.test_version_id = p_test_version_id;

    UPDATE public.test_version_questions q
    SET position = q.position + v_offset
    WHERE q.test_version_id = p_test_version_id;

    -- Renumber remaining questions consecutively from 1.
    WITH ordered AS (
        SELECT
            q.id,
            ROW_NUMBER() OVER (ORDER BY q.position)::integer AS new_position
        FROM public.test_version_questions q
        WHERE q.test_version_id = p_test_version_id
    )
    UPDATE public.test_version_questions q
    SET position = ordered.new_position
    FROM ordered
    WHERE q.id = ordered.id;

END;
$function$;


-- ------------------------------------------------------------
-- 2. Reorder all questions in a draft version
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.admin_reorder_test_version_questions(
    p_test_version_id uuid,
    p_question_ids uuid[]
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_test_id uuid;
    v_test_status text;
    v_published_at timestamptz;
    v_question_count bigint;
    v_matching_count bigint;
    v_unique_count bigint;
    v_offset integer;
BEGIN
    IF auth.uid() IS NULL
       OR public.get_my_role() IS DISTINCT FROM 'admin' THEN
        RAISE EXCEPTION 'Admin access required.';
    END IF;

    IF p_question_ids IS NULL
       OR cardinality(p_question_ids) = 0 THEN
        RAISE EXCEPTION 'The question order cannot be empty.';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM unnest(p_question_ids) AS requested(question_id)
        WHERE requested.question_id IS NULL
    ) THEN
        RAISE EXCEPTION 'Question IDs cannot contain null values.';
    END IF;

    -- Reject duplicate IDs.
    SELECT COUNT(DISTINCT requested.question_id)
    INTO v_unique_count
    FROM unnest(p_question_ids) AS requested(question_id);

    IF v_unique_count <> cardinality(p_question_ids) THEN
        RAISE EXCEPTION 'Duplicate question IDs are not allowed.';
    END IF;

    -- Determine the parent test.
    SELECT tv.test_id
    INTO v_test_id
    FROM public.test_versions tv
    WHERE tv.id = p_test_version_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Test version not found.';
    END IF;

    -- Lock parent first.
    SELECT t.status
    INTO v_test_status
    FROM public.tests t
    WHERE t.id = v_test_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Parent test not found.';
    END IF;

    IF v_test_status = 'archived' THEN
        RAISE EXCEPTION 'Archived tests cannot be modified.';
    END IF;

    -- Lock and validate the version.
    SELECT tv.published_at
    INTO v_published_at
    FROM public.test_versions tv
    WHERE tv.id = p_test_version_id
      AND tv.test_id = v_test_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Test version not found.';
    END IF;

    IF v_published_at IS NOT NULL THEN
        RAISE EXCEPTION
            'Questions in published test versions cannot be reordered.';
    END IF;

    -- Verify that the supplied list contains every existing
    -- question exactly once.
    SELECT COUNT(*)
    INTO v_question_count
    FROM public.test_version_questions q
    WHERE q.test_version_id = p_test_version_id;

    IF cardinality(p_question_ids)::bigint <> v_question_count THEN
        RAISE EXCEPTION
            'The supplied order must contain every question in this version.';
    END IF;

    SELECT COUNT(*)
    INTO v_matching_count
    FROM public.test_version_questions q
    WHERE q.test_version_id = p_test_version_id
      AND q.id = ANY(p_question_ids);

    IF v_matching_count <> v_question_count THEN
        RAISE EXCEPTION
            'The supplied order contains questions outside this version.';
    END IF;

    -- Move all positions to a temporary range to avoid collisions
    -- with the existing unique (test_version_id, position) constraint.
    SELECT COALESCE(MAX(q.position), 0) + 1
    INTO v_offset
    FROM public.test_version_questions q
    WHERE q.test_version_id = p_test_version_id;

    UPDATE public.test_version_questions q
    SET position = q.position + v_offset
    WHERE q.test_version_id = p_test_version_id;

    -- Apply the requested order, using array order as position.
    WITH requested AS (
        SELECT
            item.question_id,
            item.ordinality::integer AS new_position
        FROM unnest(p_question_ids)
             WITH ORDINALITY AS item(question_id, ordinality)
    )
    UPDATE public.test_version_questions q
    SET position = requested.new_position
    FROM requested
    WHERE q.id = requested.question_id
      AND q.test_version_id = p_test_version_id;

END;
$function$;


-- ------------------------------------------------------------
-- 3. Restrict execution to authenticated users.
-- Admin authorization is enforced inside each function.
-- ------------------------------------------------------------

REVOKE ALL ON FUNCTION
    public.admin_remove_question_from_test_version(uuid, uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.admin_remove_question_from_test_version(uuid, uuid)
TO authenticated;


REVOKE ALL ON FUNCTION
    public.admin_reorder_test_version_questions(uuid, uuid[])
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.admin_reorder_test_version_questions(uuid, uuid[])
TO authenticated;