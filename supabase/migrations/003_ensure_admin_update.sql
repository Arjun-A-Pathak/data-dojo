-- Ensure admin can upsert bank questions + confirm admin flag for your account.
-- Run in SQL Editor after 001 + 002 migrations.

alter table public.custom_questions
  add column if not exists updated_at timestamptz not null default now();

drop policy if exists "custom_questions_update_admin" on public.custom_questions;
create policy "custom_questions_update_admin"
  on public.custom_questions for update
  to authenticated
  using (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.is_admin
  ))
  with check (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.is_admin
  ));

-- Make sure your admin email is flagged (safe to re-run)
update public.profiles
set is_admin = true
where lower(email) = 'arjunpathak2018@gmail.com';
