
-- ============================================================
-- MOCKROOM: QUESTION BANK AND TEST VERSIONING
-- Migration 002
-- ============================================================

-- 1. REUSABLE QUESTION BANK
-- Questions are editable source records.
-- Correct answers and explanations are stored separately.

create or replace function private.valid_question_options(
    p_options jsonb
)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
    option_count integer;
    distinct_id_count integer;
begin
    if jsonb_typeof(p_options) is distinct from 'array' then
        return false;
    end if;

    option_count := jsonb_array_length(p_options);

    if option_count < 2 or option_count > 8 then
        return false;
    end if;

    if exists (
        select 1
        from jsonb_array_elements(p_options) as option_item(value)
        where jsonb_typeof(option_item.value) <> 'object'
           or jsonb_typeof(option_item.value -> 'id') <> 'string'
           or nullif(btrim(option_item.value ->> 'id'), '') is null
    ) then
        return false;
    end if;

    select count(distinct option_item.value ->> 'id')
    into distinct_id_count
    from jsonb_array_elements(p_options) as option_item(value);

    return distinct_id_count = option_count;
end;
$$;

grant usage on schema private to authenticated;

grant execute on function private.valid_question_options(jsonb)
to authenticated;

create or replace function private.valid_question_answer(
    p_question_type text,
    p_options jsonb,
    p_answer_key jsonb
)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
    answer_count integer;
    distinct_answer_count integer;
begin
    if p_question_type = 'mcq' then
        if jsonb_typeof(p_answer_key) is distinct from 'string' then
            return false;
        end if;

        return exists (
            select 1
            from jsonb_array_elements(p_options) as option_item(value)
            where option_item.value ->> 'id' = p_answer_key #>> '{}'
        );

    elsif p_question_type = 'msq' then
        if jsonb_typeof(p_answer_key) is distinct from 'array' then
            return false;
        end if;

        answer_count := jsonb_array_length(p_answer_key);

        if answer_count = 0 then
            return false;
        end if;

        if exists (
            select 1
            from jsonb_array_elements(p_answer_key) as answer_item(value)
            where jsonb_typeof(answer_item.value) is distinct from 'string'
               or nullif(btrim(answer_item.value #>> '{}'), '') is null
        ) then
            return false;
        end if;

        select count(distinct answer_item.value #>> '{}')
        into distinct_answer_count
        from jsonb_array_elements(p_answer_key) as answer_item(value);

        if distinct_answer_count <> answer_count then
            return false;
        end if;

        return not exists (
            select 1
            from jsonb_array_elements(p_answer_key) as answer_item(value)
            where not exists (
                select 1
                from jsonb_array_elements(p_options) as option_item(value)
                where option_item.value ->> 'id' =
                    answer_item.value #>> '{}'
            )
        );

    elsif p_question_type = 'nat' then
        if jsonb_typeof(p_answer_key) is distinct from 'object' then
            return false;
        end if;

        if jsonb_typeof(p_answer_key -> 'min') is distinct from 'number'
           or jsonb_typeof(p_answer_key -> 'max') is distinct from 'number' then
            return false;
        end if;

        return (p_answer_key ->> 'min')::numeric
            <= (p_answer_key ->> 'max')::numeric;
    end if;

    return false;
end;
$$;

revoke all on function private.valid_question_answer(
    text, jsonb, jsonb
) from public, anon, authenticated;

create table public.questions (
    id uuid primary key default gen_random_uuid(),

    created_by uuid not null
        references auth.users(id) on delete restrict,

    question_type text not null
        check (question_type in ('mcq', 'msq', 'nat')),

    subject text not null
        check (char_length(btrim(subject)) between 1 and 120),

    topic text not null
        check (char_length(btrim(topic)) between 1 and 160),

    difficulty text
        check (difficulty in ('easy', 'medium', 'hard')),

    prompt jsonb not null
        check (jsonb_typeof(prompt) in ('object', 'array')),

    options jsonb not null default '[]'::jsonb
        check (jsonb_typeof(options) = 'array'),

    tags text[] not null default '{}',

    marks numeric(8,2) not null default 1
        check (marks > 0),

    negative_marks numeric(8,2) not null default 0
        check (negative_marks >= 0 AND negative_marks <= marks),

    is_active boolean not null default true,

    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint questions_options_valid check (
    (
        question_type in ('mcq', 'msq')
        and private.valid_question_options(options)
    )
    or
    (
        question_type = 'nat'
        and options = '[]'::jsonb
    )
)
);

-- 2. PROTECTED QUESTION ANSWERS

-- ANSWER KEY FORMAT
--
-- MCQ:
-- JSON string containing one option ID, e.g. "A".
--
-- MSQ:
-- JSON array of unique option IDs, e.g. ["A", "C"].
--
-- NAT:
-- JSON object containing the inclusive accepted range,
-- e.g. {"min": 2.49, "max": 2.51}.
--
-- MCQ/MSQ options must be objects with unique string IDs.
-- The same answer-key format is used for published snapshots.

create table private.question_answers (
    question_id uuid primary key
        references public.questions(id) on delete cascade,

    answer_key jsonb not null
        check (jsonb_typeof(answer_key) in
            ('object', 'array', 'string')),

    explanation jsonb not null default '{}'::jsonb
        check (jsonb_typeof(explanation) in ('object', 'array')),

    updated_at timestamptz not null default now()
);

alter table private.question_answers enable row level security;

revoke all on table private.question_answers
from public, anon, authenticated;

-- Prevent question edits from invalidating an existing answer key.

create or replace function private.validate_source_question_answer()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_answer_key jsonb;
begin
    if new.question_type is distinct from old.question_type
       or new.options is distinct from old.options then

        select qa.answer_key
        into v_answer_key
        from private.question_answers qa
        where qa.question_id = old.id
        for share;

        if found and not private.valid_question_answer(
            new.question_type,
            new.options,
            v_answer_key
        ) then
            raise exception
                'Question type or options would invalidate its existing answer key.';
        end if;
    end if;

    return new;
end;
$$;

create trigger validate_source_question_answer
before update of question_type, options
on public.questions
for each row
execute function private.validate_source_question_answer();

-- 3. TEST MANAGEMENT

create table public.tests (
    id uuid primary key default gen_random_uuid(),

    created_by uuid not null
        references auth.users(id) on delete restrict,

    title text not null
        check (char_length(btrim(title)) between 1 and 200),

    description text,

    instructions jsonb not null default '[]'::jsonb
        check (jsonb_typeof(instructions) in ('object', 'array')),

    duration_minutes integer not null
        check (duration_minutes between 1 and 1440),

    visibility text not null default 'private'
        check (visibility in ('public', 'unlisted', 'private')),

    status text not null default 'draft'
        check (status in ('draft', 'published', 'archived')),

    published_version_id uuid,

    settings jsonb not null default '{}'::jsonb
        check (jsonb_typeof(settings) = 'object'),

    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- 4. IMMUTABLE PUBLISHED TEST VERSIONS

create table public.test_versions (
    id uuid primary key default gen_random_uuid(),

    test_id uuid not null
        references public.tests(id) on delete restrict,

    version_number integer not null
        check (version_number > 0),

    created_by uuid not null
        references auth.users(id) on delete restrict,

    title text not null,
    description text,

    instructions jsonb not null,

    duration_minutes integer not null
        check (duration_minutes between 1 and 1440),

    question_count integer not null
        check (question_count >= 0),

    total_marks numeric(10,2) not null
        check (total_marks >= 0),

    settings jsonb not null default '{}'::jsonb
        check (jsonb_typeof(settings) = 'object'),

    published_at timestamptz,
    created_at timestamptz not null default now(),

    unique (test_id, version_number),
    unique (test_id, id)
);

-- A test can reference only a version belonging to itself.
alter table public.tests
add constraint tests_published_version_fk
foreign key (id, published_version_id)
references public.test_versions(test_id, id)
deferrable initially deferred;

-- A published test must have a published version.
alter table public.tests
add constraint tests_published_version_required
check (status <> 'published' OR published_version_id IS NOT NULL);

-- Ensure a published test always references a finalized version.
create or replace function private.validate_published_test_version()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    version_is_published boolean;
begin
    if new.status = 'published' then
        select tv.published_at is not null
        into version_is_published
        from public.test_versions tv
        where tv.id = new.published_version_id
          and tv.test_id = new.id;

        if coalesce(version_is_published, false) = false then
            raise exception
                'A test can only be published with a finalized version.';
        end if;
    end if;

    return new;
end;
$$;

create trigger validate_published_test_version
before insert or update of status, published_version_id
on public.tests
for each row
execute function private.validate_published_test_version();

-- 5. SNAPSHOTS OF QUESTIONS INSIDE PUBLISHED TESTS
-- These records preserve the original question content.

create table public.test_version_questions (
    id uuid primary key default gen_random_uuid(),

    test_version_id uuid not null
        references public.test_versions(id) on delete cascade,

    source_question_id uuid
        references public.questions(id) on delete restrict,

    position integer not null
        check (position > 0),

    section_name text,

    question_type text not null
        check (question_type in ('mcq', 'msq', 'nat')),

    prompt jsonb not null
        check (jsonb_typeof(prompt) in ('object', 'array')),

    options jsonb not null default '[]'::jsonb
        check (jsonb_typeof(options) = 'array'),

    marks numeric(8,2) not null
        check (marks > 0),

    negative_marks numeric(8,2) not null default 0
        check (negative_marks >= 0 AND negative_marks <= marks),

    unique (test_version_id, position),

    constraint version_question_options_valid check (
    (
        question_type in ('mcq', 'msq')
        and private.valid_question_options(options)
    )
    or
    (
        question_type = 'nat'
        and options = '[]'::jsonb
    )
)
);

-- 6. PROTECTED SNAPSHOT ANSWERS
-- Students must never receive these before submission.

create table private.test_version_answers (
    test_version_question_id uuid primary key
        references public.test_version_questions(id) on delete cascade,

    answer_key jsonb not null
        check (jsonb_typeof(answer_key) in ('object', 'array', 'string')),

    explanation jsonb not null default '{}'::jsonb
        check (jsonb_typeof(explanation) in ('object', 'array')),

    created_at timestamptz not null default now()
);

create or replace function private.validate_test_version_answer()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_question_type text;
    v_options jsonb;
begin
    select q.question_type, q.options
    into v_question_type, v_options
    from public.test_version_questions q
    where q.id = new.test_version_question_id
    for share;

    if not found then
        raise exception 'Test version question not found.';
    end if;

    if not private.valid_question_answer(
        v_question_type,
        v_options,
        new.answer_key
    ) then
        raise exception
            'Snapshot answer does not match its question type or available options.';
    end if;

    return new;
end;
$$;

create trigger validate_test_version_answer
before insert or update on private.test_version_answers
for each row
execute function private.validate_test_version_answer();

alter table private.test_version_answers enable row level security;

revoke all on table private.test_version_answers
from public, anon, authenticated;


-- 7. PROTECT PUBLISHED TEST VERSIONS AND SNAPSHOTS

-- Published versions cannot be modified or deleted.
-- Draft versions remain editable.

create or replace function private.prevent_published_version_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if tg_op = 'INSERT' then
        if new.published_at is not null then
            raise exception
                'New test versions must be created as drafts.';
        end if;

        return new;
    end if;

    if old.published_at is not null then
        raise exception
            'Published test versions are immutable. Create a new version instead.';
    end if;

    if tg_op = 'DELETE' then
        return old;
    end if;

    return new;
end;
$$;

drop trigger if exists prevent_test_version_mutation
on public.test_versions;

create trigger prevent_test_version_mutation
before insert or update or delete on public.test_versions
for each row
execute function private.prevent_published_version_mutation();


-- Prevent modifications to question snapshots belonging
-- to published versions. Draft snapshots remain editable.

create or replace function private.guard_test_version_question_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
    version_published_at timestamptz;
begin
    if tg_op in ('UPDATE', 'DELETE') then
        select tv.published_at
        into version_published_at
        from public.test_versions tv
        where tv.id = old.test_version_id
        for share;

        if version_published_at is not null then
            raise exception
                'Questions in published test versions cannot be modified.';
        end if;
    end if;

    if tg_op in ('INSERT', 'UPDATE') then
        select tv.published_at
        into version_published_at
        from public.test_versions tv
        where tv.id = new.test_version_id
        for share;

        if version_published_at is not null then
            raise exception
                'Questions cannot be added to published test versions.';
        end if;
    end if;

    if tg_op = 'DELETE' then
        return old;
    end if;

    return new;
end;
$$;

drop trigger if exists prevent_test_version_question_mutation
on public.test_version_questions;

create trigger prevent_test_version_question_mutation
before insert or update or delete on public.test_version_questions
for each row
execute function private.guard_test_version_question_mutation();


-- Apply the same protection to answer and explanation snapshots.

create or replace function private.guard_test_version_answer_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
    version_published_at timestamptz;
begin
    if tg_op in ('UPDATE', 'DELETE') then
        select tv.published_at
        into version_published_at
        from public.test_version_questions tvq
        join public.test_versions tv
            on tv.id = tvq.test_version_id
        where tvq.id = old.test_version_question_id
        for share of tv;

        if version_published_at is not null then
            raise exception
                'Answers in published test versions cannot be modified.';
        end if;
    end if;

    if tg_op in ('INSERT', 'UPDATE') then
        select tv.published_at
        into version_published_at
        from public.test_version_questions tvq
        join public.test_versions tv
            on tv.id = tvq.test_version_id
        where tvq.id = new.test_version_question_id
        for share of tv;

        if version_published_at is not null then
            raise exception
                'Answers cannot be added to published test versions.';
        end if;
    end if;

    if tg_op = 'DELETE' then
        return old;
    end if;

    return new;
end;
$$;

drop trigger if exists prevent_test_version_answer_mutation
on private.test_version_answers;

create trigger prevent_test_version_answer_mutation
before insert or update or delete on private.test_version_answers
for each row
execute function private.guard_test_version_answer_mutation();

-- 8. AUTOMATIC UPDATED_AT TIMESTAMPS

create trigger set_questions_updated_at
before update on public.questions
for each row
execute function private.set_updated_at();

create trigger set_tests_updated_at
before update on public.tests
for each row
execute function private.set_updated_at();

-- 9. INDEXES

create index questions_subject_topic_idx
on public.questions(subject, topic);

create index questions_type_idx
on public.questions(question_type);

create index questions_created_by_idx
on public.questions(created_by);

create index tests_status_visibility_idx
on public.tests(status, visibility);

create index tests_created_by_idx
on public.tests(created_by);

create index test_versions_test_id_idx
on public.test_versions(test_id);

create index test_version_questions_version_position_idx
on public.test_version_questions(test_version_id, position);

-- 10. ENABLE ROW LEVEL SECURITY

alter table public.questions enable row level security;
alter table public.tests enable row level security;
alter table public.test_versions enable row level security;
alter table public.test_version_questions enable row level security;

-- 11. QUESTION BANK PERMISSIONS
-- Only administrators can directly manage reusable questions.

revoke all on table public.questions from anon, authenticated;
grant select, insert, update
on table public.questions to authenticated;

create policy "Admins can manage questions"
on public.questions
for all
to authenticated
using ((select public.get_my_role()) = 'admin')
with check ((select public.get_my_role()) = 'admin');

-- 12. TEST PERMISSIONS

revoke all on table public.tests from anon, authenticated;
grant select, insert, update, delete
on table public.tests to authenticated;

-- Test metadata can be edited directly by administrators.
-- Publication state must only be changed through secure RPCs.

revoke update on table public.tests
from authenticated;

grant update (
    title,
    description,
    instructions,
    duration_minutes,
    visibility,
    settings
)
on table public.tests to authenticated;

create policy "Admins can manage tests"
on public.tests
for all
to authenticated
using ((select public.get_my_role()) = 'admin')
with check ((select public.get_my_role()) = 'admin');

-- Students can directly discover only published public tests.
-- Unlisted and private tests require a separate authorized
-- shared-link access mechanism.

create policy "Students can view published public tests"
on public.tests
for select
to authenticated
using (
    status = 'published'
    and visibility = 'public'
);

-- 13. PUBLISHED VERSION PERMISSIONS

revoke all on table public.test_versions
from anon, authenticated;

grant select, insert, update, delete
on table public.test_versions to authenticated;

create policy "Admins can manage test version creation"
on public.test_versions
for insert
to authenticated
with check ((select public.get_my_role()) = 'admin');

create policy "Admins can view all test versions"
on public.test_versions
for select
to authenticated
using ((select public.get_my_role()) = 'admin');

create policy "Admins can update draft test versions"
on public.test_versions
for update
to authenticated
using (
    (select public.get_my_role()) = 'admin'
    and published_at is null
)
with check (
    (select public.get_my_role()) = 'admin'
    and published_at is null
);

create policy "Admins can delete draft test versions"
on public.test_versions
for delete
to authenticated
using (
    (select public.get_my_role()) = 'admin'
    and published_at is null
);

create policy "Students can view current public test versions"
on public.test_versions
for select
to authenticated
using (
    exists (
        select 1
        from public.tests t
        where t.id = test_versions.test_id
          and t.status = 'published'
          and t.visibility = 'public'
          and t.published_version_id = test_versions.id
          and test_versions.published_at is not null
    )
);

-- 14. PUBLISHED QUESTION SNAPSHOT PERMISSIONS

revoke all on table public.test_version_questions
from anon, authenticated;

grant select, insert, update, delete
on table public.test_version_questions to authenticated;

create policy "Admins can insert test question snapshots"
on public.test_version_questions
for insert
to authenticated
with check ((select public.get_my_role()) = 'admin');

create policy "Admins can view all question snapshots"
on public.test_version_questions
for select
to authenticated
using ((select public.get_my_role()) = 'admin');

create policy "Admins can update draft question snapshots"
on public.test_version_questions
for update
to authenticated
using (
    (select public.get_my_role()) = 'admin'
    and exists (
        select 1
        from public.test_versions tv
        where tv.id = test_version_questions.test_version_id
          and tv.published_at is null
    )
)
with check (
    (select public.get_my_role()) = 'admin'
    and exists (
        select 1
        from public.test_versions tv
        where tv.id = test_version_questions.test_version_id
          and tv.published_at is null
    )
);

create policy "Admins can delete draft question snapshots"
on public.test_version_questions
for delete
to authenticated
using (
    (select public.get_my_role()) = 'admin'
    and exists (
        select 1
        from public.test_versions tv
        where tv.id = test_version_questions.test_version_id
          and tv.published_at is null
    )
);

create policy "Students can view current public test questions"
on public.test_version_questions
for select
to authenticated
using (
    exists (
        select 1
        from public.test_versions tv
        join public.tests t on t.id = tv.test_id
        where tv.id = test_version_questions.test_version_id
          and t.status = 'published'
          and t.visibility = 'public'
          and t.published_version_id = tv.id
          and tv.published_at is not null
    )
);

-- 15. SECURE ADMIN ACCESS TO QUESTION ANSWERS

create or replace function public.admin_set_question_answer(
    p_question_id uuid,
    p_answer_key jsonb,
    p_explanation jsonb default '{}'::jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_question_type text;
    v_options jsonb;
begin
    if (select public.get_my_role()) is distinct from 'admin' then
        raise exception 'Administrator access required'
            using errcode = '42501';
    end if;

    if p_answer_key is null then
        raise exception 'Answer key is required';
    end if;

    select q.question_type, q.options
    into v_question_type, v_options
    from public.questions q
    where q.id = p_question_id
    for update;

    if not found then
        raise exception 'Question not found';
    end if;

    if not private.valid_question_answer(
        v_question_type,
        v_options,
        p_answer_key
    ) then
        raise exception
            'Answer key does not match the question type or available options.';
    end if;

    insert into private.question_answers (
        question_id,
        answer_key,
        explanation
    )
    values (
        p_question_id,
        p_answer_key,
        coalesce(p_explanation, '{}'::jsonb)
    )
    on conflict (question_id)
    do update set
        answer_key = excluded.answer_key,
        explanation = excluded.explanation,
        updated_at = now();
end;
$$;

revoke all on function public.admin_set_question_answer(
    uuid, jsonb, jsonb
) from public, anon;

grant execute on function public.admin_set_question_answer(
    uuid, jsonb, jsonb
) to authenticated;

create or replace function public.admin_get_question_answer(
    p_question_id uuid
)
returns table (
    answer_key jsonb,
    explanation jsonb
)
language plpgsql
security definer
set search_path = ''
as $$
begin
    if (select public.get_my_role()) is distinct from 'admin' then
        raise exception 'Administrator access required'
            using errcode = '42501';
    end if;

    return query
    select qa.answer_key, qa.explanation
    from private.question_answers qa
    where qa.question_id = p_question_id;
end;
$$;

revoke all on function public.admin_get_question_answer(uuid)
from public, anon;

grant execute on function public.admin_get_question_answer(uuid)
to authenticated;

-- Add a reusable question and its protected answer
-- to a draft test version atomically.

create or replace function public.admin_add_question_to_test_version(
    p_test_version_id uuid,
    p_source_question_id uuid,
    p_position integer,
    p_section_name text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_published_at timestamptz;
    v_question public.questions%rowtype;
    v_answer_key jsonb;
    v_explanation jsonb;
    v_snapshot_question_id uuid;
begin
    if (select public.get_my_role()) is distinct from 'admin' then
        raise exception 'Administrator access required'
            using errcode = '42501';
    end if;

    if p_position is null or p_position <= 0 then
        raise exception 'Question position must be positive.';
    end if;

    -- Lock the draft version against concurrent publishing.
    select tv.published_at
    into v_published_at
    from public.test_versions tv
    where tv.id = p_test_version_id
    for update;

    if not found then
        raise exception 'Test version not found.';
    end if;

    if v_published_at is not null then
        raise exception 'Published versions cannot be modified.';
    end if;

    -- Lock the source question against concurrent edits
    -- while its content and answer are being copied.
    select q.*
    into v_question
    from public.questions q
    where q.id = p_source_question_id
      and q.is_active = true
    for share;

    if not found then
        raise exception 'Active source question not found.';
    end if;

    select qa.answer_key, qa.explanation
    into v_answer_key, v_explanation
    from private.question_answers qa
    where qa.question_id = p_source_question_id;

    if not found then
        raise exception 'Source question does not have an answer key.';
    end if;

    if not private.valid_question_answer(
        v_question.question_type,
        v_question.options,
        v_answer_key
    ) then
        raise exception 'Source question has an invalid answer key.';
    end if;

    -- Create the question snapshot.
    insert into public.test_version_questions (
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
    values (
        p_test_version_id,
        p_source_question_id,
        p_position,
        p_section_name,
        v_question.question_type,
        v_question.prompt,
        v_question.options,
        v_question.marks,
        v_question.negative_marks
    )
    returning id into v_snapshot_question_id;

    -- Copy the answer into protected storage.
    insert into private.test_version_answers (
        test_version_question_id,
        answer_key,
        explanation
    )
    values (
        v_snapshot_question_id,
        v_answer_key,
        v_explanation
    );

    return v_snapshot_question_id;
end;
$$;

revoke all on function public.admin_add_question_to_test_version(
    uuid, uuid, integer, text
) from public, anon, authenticated;

grant execute on function public.admin_add_question_to_test_version(
    uuid, uuid, integer, text
) to authenticated;

-- Restrict direct execution of private-schema functions.
revoke execute on all functions in schema private
from public, anon, authenticated;

-- Required by question-table CHECK constraints.
grant execute on function private.valid_question_options(jsonb)
to authenticated;

-- Publish a complete test version atomically.
-- Validate all question snapshots and protected answer keys,
-- calculate final totals, freeze the version, and update the test.

create or replace function public.admin_publish_test_version(
    p_test_version_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_test_id uuid;
    v_version_number integer;
    v_published_at timestamptz;
    v_test_status text;
    v_existing_published_version_id uuid;
    v_existing_version_number integer;
    v_question_count integer;
    v_total_marks numeric(10,2);
begin
    if (select public.get_my_role()) is distinct from 'admin' then
        raise exception 'Administrator access required'
            using errcode = '42501';
    end if;

    -- Lock the version against concurrent question modifications.
    select
        tv.test_id,
        tv.version_number,
        tv.published_at
    into
        v_test_id,
        v_version_number,
        v_published_at
    from public.test_versions tv
    where tv.id = p_test_version_id
    for update;

    if not found then
        raise exception 'Test version not found.';
    end if;

    if v_published_at is not null then
        raise exception 'This version has already been published.';
    end if;

    -- Lock the parent test to serialize publication of its versions.
    select
        t.status,
        t.published_version_id
    into
        v_test_status,
        v_existing_published_version_id
    from public.tests t
    where t.id = v_test_id
    for update;

    if not found then
        raise exception 'Parent test not found.';
    end if;

    if v_test_status = 'archived' then
        raise exception 'Archived tests cannot be published.';
    end if;

    -- Prevent an older version from replacing a newer publication.
    if v_existing_published_version_id is not null then
        select tv.version_number
        into v_existing_version_number
        from public.test_versions tv
        where tv.id = v_existing_published_version_id;

        if v_version_number <= v_existing_version_number then
            raise exception
                'The new version number must exceed the currently published version.';
        end if;
    end if;

    -- Calculate the actual question count and total marks.
    select
        count(*)::integer,
        coalesce(sum(q.marks), 0)::numeric(10,2)
    into
        v_question_count,
        v_total_marks
    from public.test_version_questions q
    where q.test_version_id = p_test_version_id;

    if v_question_count = 0 then
        raise exception 'A test must contain at least one question.';
    end if;

    -- Every question must have a valid protected answer snapshot.
    if exists (
        select 1
        from public.test_version_questions q
        left join private.test_version_answers a
            on a.test_version_question_id = q.id
        where q.test_version_id = p_test_version_id
          and (
              a.test_version_question_id is null
              or not private.valid_question_answer(
                  q.question_type,
                  q.options,
                  a.answer_key
              )
          )
    ) then
        raise exception
            'Every question must have a valid answer key before publication.';
    end if;

    -- Finalize and freeze this version.
    update public.test_versions
    set
        question_count = v_question_count,
        total_marks = v_total_marks,
        published_at = now()
    where id = p_test_version_id;

    -- Atomically make this version the current published version.
    update public.tests
    set
        published_version_id = p_test_version_id,
        status = 'published'
    where id = v_test_id;

    return p_test_version_id;
end;
$$;

revoke all on function public.admin_publish_test_version(uuid)
from public, anon, authenticated;

grant execute on function public.admin_publish_test_version(uuid)
to authenticated;

-- Archive a test without deleting its published version
-- or historical test data.

create or replace function public.admin_archive_test(
    p_test_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_status text;
begin
    if (select public.get_my_role()) is distinct from 'admin' then
        raise exception 'Administrator access required'
            using errcode = '42501';
    end if;

    select t.status
    into v_status
    from public.tests t
    where t.id = p_test_id
    for update;

    if not found then
        raise exception 'Test not found.';
    end if;

    if v_status = 'archived' then
        return;
    end if;

    update public.tests
    set status = 'archived'
    where id = p_test_id;
end;
$$;

revoke all on function public.admin_archive_test(uuid)
from public, anon, authenticated;

grant execute on function public.admin_archive_test(uuid)
to authenticated;

-- ============================================================
-- END OF MIGRATION 002
-- ============================================================
