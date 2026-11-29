-- DataDojo app schema (run in Supabase SQL editor or via CLI)

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  name text not null default '',
  is_admin boolean not null default false,
  is_premium boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  question_id text not null,
  solved boolean not null default false,
  solved_at timestamptz,
  attempts integer not null default 0,
  last_result_match boolean,
  updated_at timestamptz not null default now(),
  primary key (user_id, question_id)
);

create table if not exists public.custom_questions (
  id text primary key,
  number integer not null,
  title text not null,
  prompt text not null,
  explanation text not null default '',
  solution_sql text not null,
  starter_sql text not null default '-- Write your SQL solution here\n',
  difficulty text not null check (difficulty in ('Beginner', 'Intermediate', 'Advanced')),
  topic text not null default 'Custom',
  tags text[] not null default '{}',
  input_note text not null default '',
  expected_output_note text not null default '',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.progress enable row level security;
alter table public.custom_questions enable row level security;

grant usage on schema public to anon, authenticated;
grant select, insert, update on table public.profiles to authenticated;
grant select on table public.profiles to anon;
grant select, insert, update on table public.progress to authenticated;
grant select on table public.custom_questions to anon, authenticated;
grant insert, update, delete on table public.custom_questions to authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  admin_emails text[] := array['arjunpathak2018@gmail.com'];
begin
  insert into public.profiles (id, email, name, is_admin)
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    lower(new.email) = any (admin_emails)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Profiles policies
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Progress policies
create policy "progress_select_own"
  on public.progress for select
  using (auth.uid() = user_id);

create policy "progress_insert_own"
  on public.progress for insert
  with check (auth.uid() = user_id);

create policy "progress_update_own"
  on public.progress for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Custom questions: everyone can read; only admins write
create policy "custom_questions_select_all"
  on public.custom_questions for select
  to anon, authenticated
  using (true);

create policy "custom_questions_insert_admin"
  on public.custom_questions for insert
  to authenticated
  with check (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.is_admin
  ));

create policy "custom_questions_delete_admin"
  on public.custom_questions for delete
  to authenticated
  using (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.is_admin
  ));
