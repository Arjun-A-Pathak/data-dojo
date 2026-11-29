-- Fix table privileges + allow users to insert their own profile row.
-- Run this in the Supabase SQL Editor if you already applied 001_init.sql.

grant usage on schema public to anon, authenticated;

grant select, insert, update on table public.profiles to authenticated;
grant select on table public.profiles to anon;

grant select, insert, update on table public.progress to authenticated;

grant select on table public.custom_questions to anon, authenticated;
grant insert, update, delete on table public.custom_questions to authenticated;

-- Allow authenticated users to create their own profile (trigger also does this)
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

-- Custom questions: allow anon read (catalog) as well as authenticated
drop policy if exists "custom_questions_select_all" on public.custom_questions;
create policy "custom_questions_select_all"
  on public.custom_questions for select
  to anon, authenticated
  using (true);
