-- ============================================================================
-- Migration 016: Workout Journal Reflections (Stage 10 Feature 9)
-- Private post-activity reflections protected by strict auth.uid() RLS.
-- ============================================================================

create table if not exists public.workout_journal (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  entry_id text not null,
  entry_date date not null,
  activity_focus text not null default 'Workout',
  enjoyed_note text not null default '',
  difficult_note text not null default '',
  next_time_note text not null default '',
  general_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, entry_id)
);

create index if not exists idx_workout_journal_user_date
  on public.workout_journal (user_id, entry_date desc);
