-- ============================================================================
-- Migration 004: Create saved_exercise_preferences table
-- ============================================================================

create table if not exists public.saved_exercise_preferences (
  user_id uuid not null references auth.users(id) on delete cascade,
  exercise_id text not null,
  preferred_video_url text not null default '',
  updated_at timestamptz not null default now(),
  primary key (user_id, exercise_id)
);

