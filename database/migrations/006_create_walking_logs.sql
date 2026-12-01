-- ============================================================================
-- Migration 006: Create walking_logs table for daily manual step entries
-- ============================================================================

create table if not exists public.walking_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  log_date date not null,
  steps integer not null default 0 check (steps between 0 and 100000),
  daily_goal integer not null default 8000 check (daily_goal between 1000 and 50000),
  updated_at timestamptz not null default now(),
  unique (user_id, log_date)
);

create index if not exists walking_logs_user_date_idx
  on public.walking_logs (user_id, log_date desc);

