-- Admin: allow updates + light indexing for the problem catalog

create index if not exists custom_questions_number_idx
  on public.custom_questions (number);

create index if not exists custom_questions_difficulty_idx
  on public.custom_questions (difficulty);

create index if not exists custom_questions_created_at_idx
  on public.custom_questions (created_at desc);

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
