
-- ============================================================
-- MOCKROOM: PROFILES AND ROLE MANAGEMENT
-- Migration 001
-- ============================================================

-- 1. Create a private schema for internal authorization data.
create schema if not exists private;

revoke all on schema private from public, anon, authenticated;

-- 2. Create the public user profiles table.
create table public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    full_name text not null
        check (char_length(btrim(full_name)) between 1 and 120),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- 3. Keep application roles outside the exposed public schema.
create table private.user_roles (
    user_id uuid primary key references auth.users(id) on delete cascade,
    role text not null default 'student'
        check (role in ('student', 'admin')),
    created_at timestamptz not null default now()
);

-- No direct API access to the private role table.
revoke all on table private.user_roles
from public, anon, authenticated;

alter table private.user_roles enable row level security;

-- 4. Enable Row Level Security on profiles.
alter table public.profiles enable row level security;

-- Explicitly configure API permissions.
revoke all on table public.profiles from anon, authenticated;

grant select on table public.profiles to authenticated;
grant update (full_name) on table public.profiles to authenticated;

-- 5. Provide a secure function to retrieve the current user's role.
create or replace function public.get_my_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
    select ur.role
    from private.user_roles as ur
    where ur.user_id = (select auth.uid())
    limit 1;
$$;

revoke all on function public.get_my_role() from public, anon;
grant execute on function public.get_my_role() to authenticated;

-- 6. Users can view their own profile.
-- Administrators can view all profiles.
create policy "Users can view their own profile or admins can view all"
on public.profiles
for select
to authenticated
using (
    id = (select auth.uid())
    or (select public.get_my_role()) = 'admin'
);

-- Users can update their own profile only.
create policy "Users can update their own profile"
on public.profiles
for update
to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

-- 7. Automatically update profile timestamps.
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

create trigger set_profiles_updated_at
before update on public.profiles
for each row
execute function private.set_updated_at();

-- 8. Automatically create a student profile and role
-- whenever a new Supabase Auth user registers.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    profile_name text;
begin
    profile_name := nullif(
        btrim(new.raw_user_meta_data ->> 'full_name'),
        ''
    );

    insert into public.profiles (id, full_name)
    values (new.id, coalesce(profile_name, 'Student'));

    insert into private.user_roles (user_id, role)
    values (new.id, 'student');

    return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row
execute function private.handle_new_user();

revoke all on function private.handle_new_user()
from public, anon, authenticated;

-- ============================================================
-- END OF MIGRATION
-- ============================================================
