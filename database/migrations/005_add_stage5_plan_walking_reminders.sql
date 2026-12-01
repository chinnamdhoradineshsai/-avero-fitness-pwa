-- ============================================================================
-- Migration 005: Add Stage 5 plan duration, walking, and reminder columns
-- ============================================================================

alter table public.user_preferences
  add column if not exists plan_duration text not null default '6_months'
    check (plan_duration in ('6_months', '1_year')),
  add column if not exists plan_start_date date,
  add column if not exists plan_end_date date,
  add column if not exists plan_status text not null default 'active'
    check (plan_status in ('not_started', 'active', 'paused')),
  add column if not exists include_walking boolean not null default true,
  add column if not exists workout_reminder_enabled boolean not null default false,
  add column if not exists workout_reminder_time text not null default '08:00',
  add column if not exists walking_reminder_enabled boolean not null default false,
  add column if not exists walking_reminder_time text not null default '18:00';

