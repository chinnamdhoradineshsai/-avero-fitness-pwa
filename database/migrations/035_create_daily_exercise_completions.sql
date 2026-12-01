-- ============================================================================
-- Migration 035: Per-Date Individual Exercise Completion Records
-- Stores individual exercise completion checkboxes keyed by user, date, and exercise.
-- Remains strictly protected by RLS and unaffected when weekly plans change later.
-- ============================================================================

create table if not exists public.daily_exercise_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  exercise_id text not null,
  workout_date date not null,
  day_name text not null default '',
  exercise_name text not null default '',
  completion_status text not null default 'completed'
    check (completion_status in ('completed', 'incomplete')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, workout_date, exercise_id)
);

create index if not exists idx_daily_exercise_completions_user_date
  on public.daily_exercise_completions (user_id, workout_date desc);
