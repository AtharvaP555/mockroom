
BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap WITH SCHEMA extensions;

SET LOCAL search_path = public, extensions;

SELECT plan(20);

-- --------------------------------------------------
-- 1. CREATE TEMPORARY TEST USERS
-- --------------------------------------------------

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES
(
    '11111111-1111-4111-8111-111111111111',
    'rls-admin@mockroom.test',
    '{"full_name":"RLS Admin"}'::jsonb
),
(
    '22222222-2222-4222-8222-222222222222',
    'rls-student@mockroom.test',
    '{"full_name":"RLS Student"}'::jsonb
);

UPDATE private.user_roles
SET role = 'admin'
WHERE user_id = '11111111-1111-4111-8111-111111111111';

-- --------------------------------------------------
-- 2. CREATE QUESTION AND PROTECTED ANSWER
-- --------------------------------------------------

INSERT INTO public.questions (
    id, created_by, question_type, subject, topic,
    difficulty, prompt, options, marks, negative_marks
)
VALUES (
    '33333333-3333-4333-8333-333333333333',
    '11111111-1111-4111-8111-111111111111',
    'mcq',
    'RLS Testing',
    'Access Control',
    'easy',
    '{"text":"Which option is correct?"}'::jsonb,
    '[{"id":"A","text":"Option A"},{"id":"B","text":"Option B"}]'::jsonb,
    2,
    0
);

SELECT set_config(
    'request.jwt.claim.sub',
    '11111111-1111-4111-8111-111111111111',
    true
);

SELECT public.admin_set_question_answer(
    '33333333-3333-4333-8333-333333333333',
    to_jsonb('A'::text),
    '{"text":"Option A is correct."}'::jsonb
);

-- --------------------------------------------------
-- 3. CREATE PUBLIC AND PRIVATE TESTS
-- --------------------------------------------------

INSERT INTO public.tests (
    id, created_by, title, instructions,
    duration_minutes, visibility, status
)
VALUES
(
    '44444444-4444-4444-8444-444444444444',
    '11111111-1111-4111-8111-111111111111',
    'RLS Public Test',
    '[]'::jsonb,
    30,
    'public',
    'draft'
),
(
    '55555555-5555-4555-8555-555555555555',
    '11111111-1111-4111-8111-111111111111',
    'RLS Private Test',
    '[]'::jsonb,
    30,
    'private',
    'draft'
);

-- --------------------------------------------------
-- 4. CREATE AND PUBLISH PUBLIC TEST VERSION
-- --------------------------------------------------

INSERT INTO public.test_versions (
    id, test_id, version_number, created_by, title,
    instructions, duration_minutes, question_count,
    total_marks, settings
)
VALUES (
    '66666666-6666-4666-8666-666666666666',
    '44444444-4444-4444-8444-444444444444',
    1,
    '11111111-1111-4111-8111-111111111111',
    'RLS Public Test v1',
    '[]'::jsonb,
    30,
    0,
    0,
    '{}'::jsonb
);

SELECT public.admin_add_question_to_test_version(
    '66666666-6666-4666-8666-666666666666',
    '33333333-3333-4333-8333-333333333333',
    1,
    'Main'
);

SELECT public.admin_publish_test_version(
    '66666666-6666-4666-8666-666666666666'
);

-- Publish a private test to verify student visibility restrictions.

INSERT INTO public.test_versions (
    id, test_id, version_number, created_by, title,
    instructions, duration_minutes, question_count,
    total_marks, settings
)
VALUES (
    '77777777-7777-4777-8777-777777777777',
    '55555555-5555-4555-8555-555555555555',
    1,
    '11111111-1111-4111-8111-111111111111',
    'RLS Private Test v1',
    '[]'::jsonb,
    30,
    0,
    0,
    '{}'::jsonb
);

SELECT public.admin_add_question_to_test_version(
    '77777777-7777-4777-8777-777777777777',
    '33333333-3333-4333-8333-333333333333',
    1,
    'Main'
);

SELECT public.admin_publish_test_version(
    '77777777-7777-4777-8777-777777777777'
);

-- --------------------------------------------------
-- 5. TEST AS AUTHENTICATED STUDENT
-- --------------------------------------------------

SET LOCAL ROLE authenticated;

SET LOCAL request.jwt.claim.sub =
    '22222222-2222-4222-8222-222222222222';

SELECT is(
    (SELECT count(*)::int FROM public.tests
     WHERE id = '44444444-4444-4444-8444-444444444444'),
    1,
    'Student can view a published public test'
);

SELECT is(
    (SELECT count(*)::int FROM public.tests
     WHERE id = '55555555-5555-4555-8555-555555555555'),
    0,
    'Student cannot view a published private test'
);

SELECT is(
    (SELECT count(*)::int FROM public.test_versions
     WHERE id = '77777777-7777-4777-8777-777777777777'),
    0,
    'Student cannot view a private test version'
);

SELECT is(
    (SELECT count(*)::int FROM public.test_version_questions
     WHERE test_version_id = '77777777-7777-4777-8777-777777777777'),
    0,
    'Student cannot view private test question snapshots'
);

SELECT is(
    (SELECT count(*)::int FROM public.questions
     WHERE id = '33333333-3333-4333-8333-333333333333'),
    0,
    'Student cannot view the question bank'
);

SELECT is(
    (SELECT count(*)::int FROM public.test_versions
     WHERE id = '66666666-6666-4666-8666-666666666666'),
    1,
    'Student can view the current published version'
);

SELECT is(
    (SELECT count(*)::int FROM public.test_version_questions
     WHERE test_version_id = '66666666-6666-4666-8666-666666666666'),
    1,
    'Student can view published question snapshots'
);

SELECT is(
    (SELECT count(*)::int FROM public.profiles
     WHERE id = '22222222-2222-4222-8222-222222222222'),
    1,
    'Student can view their own profile'
);

SELECT is(
    (SELECT count(*)::int FROM public.profiles
     WHERE id = '11111111-1111-4111-8111-111111111111'),
    0,
    'Student cannot view administrator profile'
);

SELECT results_eq(
    $$UPDATE public.profiles
      SET full_name = 'Updated Student'
      WHERE id = '22222222-2222-4222-8222-222222222222'
      RETURNING full_name$$,
    ARRAY['Updated Student']::text[],
    'Student can update their own profile'
);

SELECT is_empty(
    $$UPDATE public.profiles
      SET full_name = 'Unauthorized Change'
      WHERE id = '11111111-1111-4111-8111-111111111111'
      RETURNING id$$,
    'Student cannot update administrator profile'
);

SELECT ok(
    NOT has_table_privilege(
        'authenticated', 'private.question_answers', 'SELECT'
    ),
    'Student has no direct access to source answer keys'
);

SELECT ok(
    NOT has_table_privilege(
        'authenticated', 'private.test_version_answers', 'SELECT'
    ),
    'Student has no direct access to snapshot answer keys'
);

SELECT throws_ok(
    $$SELECT * FROM public.admin_get_question_answer(
        '33333333-3333-4333-8333-333333333333'::uuid
    )$$,
    '42501',
    'Administrator access required',
    'Student cannot execute administrator answer retrieval'
);

SELECT ok(
    NOT has_table_privilege('anon', 'public.tests', 'SELECT'),
    'Anonymous users have no direct test-table access'
);

SELECT ok(
    NOT has_table_privilege('anon', 'private.question_answers', 'SELECT'),
    'Anonymous users have no direct source answer access'
);

-- --------------------------------------------------
-- 6. TEST AS AUTHENTICATED ADMINISTRATOR
-- --------------------------------------------------

RESET ROLE;

SET LOCAL request.jwt.claim.sub =
    '11111111-1111-4111-8111-111111111111';

SET LOCAL ROLE authenticated;

SELECT is(
    (SELECT count(*)::int FROM public.questions
     WHERE id = '33333333-3333-4333-8333-333333333333'),
    1,
    'Administrator can view the question bank'
);

SELECT is(
    (SELECT answer_key::text
     FROM public.admin_get_question_answer(
         '33333333-3333-4333-8333-333333333333'::uuid
     )),
    '"A"',
    'Administrator can retrieve the correct answer'
);

SELECT is(
    (SELECT count(*)::int FROM public.tests
     WHERE id = '55555555-5555-4555-8555-555555555555'),
    1,
    'Administrator can view private tests'
);

SELECT is(
    (SELECT count(*)::int FROM public.profiles
     WHERE id IN (
         '11111111-1111-4111-8111-111111111111',
         '22222222-2222-4222-8222-222222222222'
     )),
    2,
    'Administrator can view both user profiles'
);

SELECT * FROM finish();

ROLLBACK;
