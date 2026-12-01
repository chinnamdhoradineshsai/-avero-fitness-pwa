-- ============================================================================
-- Migration 030: Saved Alternative Exercise Choices (Private, RLS)
-- ============================================================================

create table if not exists public.saved_exercise_alternatives (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  original_exercise_id text not null,
  alternative_exercise_id text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_saved_exercise_alternatives_user
  on public.saved_exercise_alternatives(user_id, original_exercise_id);
