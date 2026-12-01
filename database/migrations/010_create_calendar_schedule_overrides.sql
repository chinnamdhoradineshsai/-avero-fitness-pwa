-- ============================================================================
-- Migration 010: Smart Weekly Calendar Schedule Overrides (Stage 10 Feature 1)
-- Stores user-rescheduled or customized activities for specific dates.
-- ============================================================================

create table if not exists public.calendar_schedule_overrides (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  override_date date not null,
  focus text not null,
  is_rest boolean not null default false,
  is_walking_day boolean not null default false,
  duration_minutes integer not null default 30
    check (duration_minutes in (0, 15, 20, 30, 45, 60)),
  custom_routine_id text,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, override_date)
);

create index if not exists idx_calendar_overrides_user_date
  on public.calendar_schedule_overrides (user_id, override_date desc);
