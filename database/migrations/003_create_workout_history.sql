-- ============================================================================
-- Migration 003: Create workout_history table and index
-- ============================================================================

create table if not exists public.workout_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  day_name text not null,
  focus text not null,
  duration_minutes integer not null,
  completed_exercises integer not null default 0,
  total_exercises integer not null default 0,
  completed_at timestamptz not null default now()
);

create index if not exists workout_history_user_completed_idx
  on public.workout_history (user_id, completed_at desc);

