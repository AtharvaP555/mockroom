-- ============================================================
-- MOCKROOM: ATOMIC QUESTION BANK SAVE
-- Creates or updates a question and its protected answer
-- in a single database transaction.
-- ============================================================

CREATE OR REPLACE FUNCTION public.admin_save_question(
    p_question_id uuid,
    p_question_type text,
    p_subject text,
    p_topic text,
    p_difficulty text,
    p_prompt jsonb,
    p_options jsonb,
    p_tags text[],
    p_marks numeric,
    p_negative_marks numeric,
    p_is_active boolean,
    p_answer_key jsonb,
    p_explanation jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_question_id uuid;
BEGIN
    -- Only administrators may create or update questions.
    IF (SELECT public.get_my_role()) IS DISTINCT FROM 'admin' THEN
        RAISE EXCEPTION 'Administrator access required'
            USING ERRCODE = '42501';
    END IF;

    -- Validate the answer against the supplied question data.
    IF p_answer_key IS NULL THEN
        RAISE EXCEPTION 'Answer key is required';
    END IF;

    IF NOT private.valid_question_answer(
        p_question_type,
        COALESCE(p_options, '[]'::jsonb),
        p_answer_key
    ) THEN
        RAISE EXCEPTION
            'Answer key does not match the question type or available options.';
    END IF;

    IF p_explanation IS NOT NULL
       AND jsonb_typeof(p_explanation) NOT IN ('object', 'array') THEN
        RAISE EXCEPTION
            'Explanation must be a JSON object or array.';
    END IF;

    -- CREATE: Insert the question first.
    IF p_question_id IS NULL THEN

        INSERT INTO public.questions (
            created_by,
            question_type,
            subject,
            topic,
            difficulty,
            prompt,
            options,
            tags,
            marks,
            negative_marks,
            is_active
        )
        VALUES (
            (SELECT auth.uid()),
            p_question_type,
            btrim(p_subject),
            btrim(p_topic),
            p_difficulty,
            p_prompt,
            COALESCE(p_options, '[]'::jsonb),
            COALESCE(p_tags, '{}'::text[]),
            p_marks,
            p_negative_marks,
            COALESCE(p_is_active, true)
        )
        RETURNING id INTO v_question_id;

    ELSE

        -- UPDATE: Lock the existing question first.
        -- This also serializes concurrent answer updates.
        SELECT q.id
        INTO v_question_id
        FROM public.questions q
        WHERE q.id = p_question_id
        FOR UPDATE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Question not found';
        END IF;

    END IF;

    -- Save the protected answer before updating question options.
    -- The existing validation trigger will now see this answer.
    INSERT INTO private.question_answers (
        question_id,
        answer_key,
        explanation
    )
    VALUES (
        v_question_id,
        p_answer_key,
        COALESCE(p_explanation, '{}'::jsonb)
    )
    ON CONFLICT (question_id)
    DO UPDATE SET
        answer_key = EXCLUDED.answer_key,
        explanation = EXCLUDED.explanation,
        updated_at = now();

    -- UPDATE: Apply the new question content after its answer
    -- has been updated. Any failure rolls back both operations.
    IF p_question_id IS NOT NULL THEN

        UPDATE public.questions q
        SET
            question_type = p_question_type,
            subject = btrim(p_subject),
            topic = btrim(p_topic),
            difficulty = p_difficulty,
            prompt = p_prompt,
            options = COALESCE(p_options, '[]'::jsonb),
            tags = COALESCE(p_tags, '{}'::text[]),
            marks = p_marks,
            negative_marks = p_negative_marks,
            is_active = COALESCE(p_is_active, true),
            updated_at = now()
        WHERE q.id = v_question_id;

    END IF;

    RETURN v_question_id;
END;
$$;

-- Restrict execution to authenticated users.
-- Administrator authorization is enforced inside the function.
REVOKE ALL ON FUNCTION public.admin_save_question(
    uuid, text, text, text, text, jsonb, jsonb,
    text[], numeric, numeric, boolean, jsonb, jsonb
) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.admin_save_question(
    uuid, text, text, text, text, jsonb, jsonb,
    text[], numeric, numeric, boolean, jsonb, jsonb
) TO authenticated;