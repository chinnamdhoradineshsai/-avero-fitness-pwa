-- ============================================================================
-- Migration 002: Create user_preferences table
-- ============================================================================

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  daily_step_target integer not null default 8000
    check (daily_step_target between 1000 and 50000),
  preferred_duration integer not null default 30
    check (preferred_duration in (15, 20, 30, 45, 60)),
  updated_at timestamptz not null default now()
);

