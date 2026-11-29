-- Allow questions to point at existing shared/system tables without a new CSV

alter table public.custom_questions
  add column if not exists related_tables text[] not null default '{}';
