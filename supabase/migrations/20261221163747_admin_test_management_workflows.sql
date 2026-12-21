-- ============================================================
-- MOCKROOM: TEST MANAGEMENT WORKFLOWS
-- Atomic creation, revision cloning and publication sync.
-- ============================================================


-- 1. CREATE A TEST AND ITS INITIAL DRAFT VERSION ATOMICALLY

CREATE OR REPLACE FUNCTION public.admin_create_test(
    p_title text,
    p_description text,
    p_instructions jsonb,
    p_duration_minutes integer,
    p_visibility text,
    p_settings jsonb
)
RETURNS TABLE (
    test_id uuid,
    test_version_id uuid
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id uuid;
    v_test_id uuid;
    v_test_version_id uuid;
BEGIN
    IF (SELECT public.get_my_role()) IS DISTINCT FROM 'admin' THEN
        RAISE EXCEPTION 'Administrator access required'
            USING ERRCODE = '42501';
    END IF;

    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authenticated user required';
    END IF;

    INSERT INTO public.tests (
        created_by,
        title,
        description,
        instructions,
        duration_minutes,
        visibility,
        status,
        settings
    )
    VALUES (
        v_user_id,
        btrim(p_title),
        p_description,
        COALESCE(p_instructions, '[]'::jsonb),
        p_duration_minutes,
        p_visibility,
        'draft',
        COALESCE(p_settings, '{}'::jsonb)
    )
    RETURNING id INTO v_test_id;

    INSERT INTO public.test_versions (
        test_id,
        version_number,
        created_by,
        title,
        description,
        instructions,
        duration_minutes,
        question_count,
        total_marks,
        settings
    )
    VALUES (
        v_test_id,
        1,
        v_user_id,
        btrim(p_title),
        p_description,
        COALESCE(p_instructions, '[]'::jsonb),
        p_duration_minutes,
        0,
        0,
        COALESCE(p_settings, '{}'::jsonb)
    )
    RETURNING id INTO v_test_version_id;

    RETURN QUERY
    SELECT v_test_id, v_test_version_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_create_test(
    text, text, jsonb, integer, text, jsonb
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.admin_create_test(
    text, text, jsonb, integer, text, jsonb
) TO authenticated;


-- 2. CREATE A NEW DRAFT BY CLONING THE LATEST PUBLISHED VERSION

CREATE OR REPLACE FUNCTION public.admin_create_test_revision(
    p_test_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id uuid;
    v_test_status text;
    v_source_version_id uuid;
    v_source_version public.test_versions%ROWTYPE;
    v_new_version_id uuid;
    v_next_version_number integer;
    v_source_question_count integer;
    v_copied_answer_count integer;
BEGIN
    IF (SELECT public.get_my_role()) IS DISTINCT FROM 'admin' THEN
        RAISE EXCEPTION 'Administrator access required'
            USING ERRCODE = '42501';
    END IF;

    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authenticated user required';
    END IF;

    -- Lock the parent test to serialize revision creation.
    SELECT t.status, t.published_version_id
    INTO v_test_status, v_source_version_id
    FROM public.tests t
    WHERE t.id = p_test_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Test not found.';
    END IF;

    IF v_test_status = 'archived' THEN
        RAISE EXCEPTION 'Archived tests cannot be revised.';
    END IF;

    IF v_test_status <> 'published'
       OR v_source_version_id IS NULL THEN
        RAISE EXCEPTION
            'Only tests with a published version can be revised.';
    END IF;

    -- Do not allow multiple simultaneous draft revisions.
    IF EXISTS (
        SELECT 1
        FROM public.test_versions tv
        WHERE tv.test_id = p_test_id
          AND tv.published_at IS NULL
    ) THEN
        RAISE EXCEPTION
            'A draft version already exists for this test.';
    END IF;

    SELECT tv.*
    INTO v_source_version
    FROM public.test_versions tv
    WHERE tv.id = v_source_version_id
      AND tv.test_id = p_test_id
      AND tv.published_at IS NOT NULL
    FOR SHARE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Published source version not found.';
    END IF;

    SELECT COALESCE(MAX(tv.version_number), 0) + 1
    INTO v_next_version_number
    FROM public.test_versions tv
    WHERE tv.test_id = p_test_id;

    -- Create the new draft using the published version's metadata.
    -- Counts are recalculated when the new version is published.
    INSERT INTO public.test_versions (
        test_id,
        version_number,
        created_by,
        title,
        description,
        instructions,
        duration_minutes,
        question_count,
        total_marks,
        settings
    )
    VALUES (
        p_test_id,
        v_next_version_number,
        v_user_id,
        v_source_version.title,
        v_source_version.description,
        v_source_version.instructions,
        v_source_version.duration_minutes,
        0,
        0,
        v_source_version.settings
    )
    RETURNING id INTO v_new_version_id;

    SELECT COUNT(*)::integer
    INTO v_source_question_count
    FROM public.test_version_questions q
    WHERE q.test_version_id = v_source_version_id;

    -- Generate new snapshot IDs and preserve their positions,
    -- sections, content and scoring.
    --
    -- Copy protected answers using the generated ID mapping.
    -- Everything runs inside this same database transaction.
    WITH snapshot_map AS MATERIALIZED (
        SELECT
            q.id AS source_snapshot_id,
            gen_random_uuid() AS new_snapshot_id,
            q.source_question_id,
            q.position,
            q.section_name,
            q.question_type,
            q.prompt,
            q.options,
            q.marks,
            q.negative_marks
        FROM public.test_version_questions q
        WHERE q.test_version_id = v_source_version_id
    ),
    inserted_snapshots AS (
        INSERT INTO public.test_version_questions (
            id,
            test_version_id,
            source_question_id,
            position,
            section_name,
            question_type,
            prompt,
            options,
            marks,
            negative_marks
        )
        SELECT
            m.new_snapshot_id,
            v_new_version_id,
            m.source_question_id,
            m.position,
            m.section_name,
            m.question_type,
            m.prompt,
            m.options,
            m.marks,
            m.negative_marks
        FROM snapshot_map m
        RETURNING id
    )
    INSERT INTO private.test_version_answers (
        test_version_question_id,
        answer_key,
        explanation
    )
    SELECT
        m.new_snapshot_id,
        a.answer_key,
        a.explanation
    FROM snapshot_map m
    JOIN private.test_version_answers a
        ON a.test_version_question_id = m.source_snapshot_id
    JOIN inserted_snapshots inserted
        ON inserted.id = m.new_snapshot_id;

    GET DIAGNOSTICS v_copied_answer_count = ROW_COUNT;

    -- A published version must have a protected answer
    -- for every question. Fail and roll back if that changes.
    IF v_copied_answer_count <> v_source_question_count THEN
        RAISE EXCEPTION
            'Revision could not copy every protected question answer.';
    END IF;

    RETURN v_new_version_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_create_test_revision(uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.admin_create_test_revision(uuid)
TO authenticated;


-- 3. PUBLISH A VERSION AND SYNCHRONIZE PARENT TEST METADATA

CREATE OR REPLACE FUNCTION public.admin_publish_test_version(
    p_test_version_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_test_id uuid;
    v_version_number integer;
    v_published_at timestamptz;

    v_title text;
    v_description text;
    v_instructions jsonb;
    v_duration_minutes integer;
    v_settings jsonb;

    v_test_status text;
    v_existing_published_version_id uuid;
    v_existing_version_number integer;

    v_question_count integer;
    v_total_marks numeric(10,2);
BEGIN
    IF (SELECT public.get_my_role()) IS DISTINCT FROM 'admin' THEN
        RAISE EXCEPTION 'Administrator access required'
            USING ERRCODE = '42501';
    END IF;

        -- Resolve the parent test ID before acquiring locks.
    SELECT tv.test_id
    INTO v_test_id
    FROM public.test_versions tv
    WHERE tv.id = p_test_version_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Test version not found.';
    END IF;

    -- Lock the parent first. Revision creation follows
    -- the same lock order.
    SELECT
        t.status,
        t.published_version_id
    INTO
        v_test_status,
        v_existing_published_version_id
    FROM public.tests t
    WHERE t.id = v_test_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Parent test not found.';
    END IF;

    -- Now lock and retrieve the version.
    SELECT
        tv.test_id,
        tv.version_number,
        tv.published_at,
        tv.title,
        tv.description,
        tv.instructions,
        tv.duration_minutes,
        tv.settings
    INTO
        v_test_id,
        v_version_number,
        v_published_at,
        v_title,
        v_description,
        v_instructions,
        v_duration_minutes,
        v_settings
    FROM public.test_versions tv
    WHERE tv.id = p_test_version_id
      AND tv.test_id = v_test_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Test version not found.';
    END IF;

    IF v_published_at IS NOT NULL THEN
        RAISE EXCEPTION 'This version has already been published.';
    END IF;

    -- Prevent an older version from replacing a newer publication.
    IF v_existing_published_version_id IS NOT NULL THEN
        SELECT tv.version_number
        INTO v_existing_version_number
        FROM public.test_versions tv
        WHERE tv.id = v_existing_published_version_id;

        IF v_version_number <= v_existing_version_number THEN
            RAISE EXCEPTION
                'The new version number must exceed the currently published version.';
        END IF;
    END IF;

    -- Calculate actual question count and total marks.
    SELECT
        COUNT(*)::integer,
        COALESCE(SUM(q.marks), 0)::numeric(10,2)
    INTO
        v_question_count,
        v_total_marks
    FROM public.test_version_questions q
    WHERE q.test_version_id = p_test_version_id;

    IF v_question_count = 0 THEN
        RAISE EXCEPTION 'A test must contain at least one question.';
    END IF;

    -- Every question must have a valid protected answer.
    IF EXISTS (
        SELECT 1
        FROM public.test_version_questions q
        LEFT JOIN private.test_version_answers a
            ON a.test_version_question_id = q.id
        WHERE q.test_version_id = p_test_version_id
          AND (
              a.test_version_question_id IS NULL
              OR NOT private.valid_question_answer(
                  q.question_type,
                  q.options,
                  a.answer_key
              )
          )
    ) THEN
        RAISE EXCEPTION
            'Every question must have a valid answer key before publication.';
    END IF;

    -- Finalize and freeze this version.
    UPDATE public.test_versions
    SET
        question_count = v_question_count,
        total_marks = v_total_marks,
        published_at = now()
    WHERE id = p_test_version_id;

    -- Synchronize versioned metadata back to the parent test.
    -- Visibility remains a parent-level access setting.
    UPDATE public.tests
    SET
        title = v_title,
        description = v_description,
        instructions = v_instructions,
        duration_minutes = v_duration_minutes,
        settings = v_settings,
        published_version_id = p_test_version_id,
        status = 'published',
        updated_at = now()
    WHERE id = v_test_id;

    RETURN p_test_version_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_publish_test_version(uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.admin_publish_test_version(uuid)
TO authenticated;

-- 4. UPDATE DRAFT TEST METADATA ATOMICALLY

CREATE OR REPLACE FUNCTION public.admin_update_test_draft(
    p_test_id uuid,
    p_test_version_id uuid,
    p_title text,
    p_description text,
    p_instructions jsonb,
    p_duration_minutes integer,
    p_visibility text,
    p_settings jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_status text;
    v_published_at timestamptz;
BEGIN
    IF (SELECT public.get_my_role()) IS DISTINCT FROM 'admin' THEN
        RAISE EXCEPTION 'Administrator access required'
            USING ERRCODE = '42501';
    END IF;

    -- Maintain the common lock order: test, then version.
    SELECT t.status
    INTO v_status
    FROM public.tests t
    WHERE t.id = p_test_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Test not found.';
    END IF;

    IF v_status = 'archived' THEN
        RAISE EXCEPTION 'Archived tests cannot be modified.';
    END IF;

    SELECT tv.published_at
    INTO v_published_at
    FROM public.test_versions tv
    WHERE tv.id = p_test_version_id
      AND tv.test_id = p_test_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Test version not found.';
    END IF;

    IF v_published_at IS NOT NULL THEN
        RAISE EXCEPTION 'Published versions cannot be modified.';
    END IF;

    UPDATE public.test_versions
    SET
        title = btrim(p_title),
        description = p_description,
        instructions = COALESCE(p_instructions, '[]'::jsonb),
        duration_minutes = p_duration_minutes,
        settings = COALESCE(p_settings, '{}'::jsonb)
    WHERE id = p_test_version_id;

    -- For an unpublished test, keep parent metadata synchronized.
    -- For a published test with a draft revision, retain the
    -- currently published metadata until the revision is published.
    UPDATE public.tests
    SET
        visibility = p_visibility,
        title = CASE WHEN v_status = 'draft'
                     THEN btrim(p_title) ELSE title END,
        description = CASE WHEN v_status = 'draft'
                           THEN p_description ELSE description END,
        instructions = CASE WHEN v_status = 'draft'
                            THEN COALESCE(p_instructions, '[]'::jsonb)
                            ELSE instructions END,
        duration_minutes = CASE WHEN v_status = 'draft'
                                 THEN p_duration_minutes
                                 ELSE duration_minutes END,
        settings = CASE WHEN v_status = 'draft'
                        THEN COALESCE(p_settings, '{}'::jsonb)
                        ELSE settings END,
        updated_at = now()
    WHERE id = p_test_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_update_test_draft(
    uuid, uuid, text, text, jsonb, integer, text, jsonb
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.admin_update_test_draft(
    uuid, uuid, text, text, jsonb, integer, text, jsonb
) TO authenticated;

-- ============================================================
-- END OF TEST MANAGEMENT WORKFLOWS
-- ============================================================