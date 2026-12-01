-- ============================================================================
-- Migration 018: Exercise Performance Tracking Logs (Stage 11 Feature 3)
-- Records genuine sets, reps, timed duration, rest duration, feeling & notes.
-- ============================================================================

create table if not exists public.exercise_performance_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  log_id text not null,
  exercise_id text not null,
  exercise_name text not null,
  completed_sets integer not null default 1 check (completed_sets between 1 and 20),
  completed_reps text not null default '',
  timed_duration_seconds integer not null default 0 check (timed_duration_seconds between 0 and 3600),
  rest_duration_seconds integer not null default 60 check (rest_duration_seconds between 0 and 600),
  difficulty_feeling text not null default ''
    check (difficulty_feeling in ('', 'Easy', 'Manageable', 'Challenging', 'Hard')),
  log_date date not null,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, log_id)
);

create index if not exists idx_performance_logs_user_ex
  on public.exercise_performance_logs (user_id, exercise_id, log_date desc);
