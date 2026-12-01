-- ============================================================================
-- Migration 007: Add workout details columns and user_achievements table
-- ============================================================================

alter table public.workout_history
  add column if not exists exercises jsonb not null default '[]'::jsonb,
  add column if not exists completion_status text not null default 'Completed';

create table if not exists public.user_achievements (
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_id text not null,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

create index if not exists user_achievements_user_unlocked_idx
  on public.user_achievements (user_id, unlocked_at desc);

