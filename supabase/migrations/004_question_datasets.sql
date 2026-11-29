-- Per-question practice tables uploaded as CSV from the admin console

create table if not exists public.question_datasets (
  id uuid primary key default gen_random_uuid(),
  question_id text not null references public.custom_questions (id) on delete cascade,
  table_name text not null,
  columns text[] not null,
  rows jsonb not null default '[]'::jsonb,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (question_id, table_name),
  constraint question_datasets_table_name_ok
    check (table_name ~ '^[a-zA-Z_][a-zA-Z0-9_]*$')
);

create index if not exists question_datasets_question_id_idx
  on public.question_datasets (question_id);

alter table public.question_datasets enable row level security;

grant select on table public.question_datasets to anon, authenticated;
grant insert, update, delete on table public.question_datasets to authenticated;

drop policy if exists "question_datasets_select_all" on public.question_datasets;
create policy "question_datasets_select_all"
  on public.question_datasets for select
  to anon, authenticated
  using (true);

drop policy if exists "question_datasets_write_admin" on public.question_datasets;
create policy "question_datasets_insert_admin"
  on public.question_datasets for insert
  to authenticated
  with check (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.is_admin
  ));

create policy "question_datasets_update_admin"
  on public.question_datasets for update
  to authenticated
  using (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.is_admin
  ))
  with check (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.is_admin
  ));

create policy "question_datasets_delete_admin"
  on public.question_datasets for delete
  to authenticated
  using (exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.is_admin
  ));
