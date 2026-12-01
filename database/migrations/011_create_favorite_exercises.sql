-- ============================================================================
-- Migration 011: Favorite Exercises Persistence (Stage 10 Feature 2)
-- Stores user-saved favorite exercise IDs with strict RLS ownership.
-- ============================================================================

create table if not exists public.user_favorite_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  exercise_id text not null,
  created_at timestamptz not null default now(),
  unique (user_id, exercise_id)
);

create index if not exists idx_favorite_exercises_user
  on public.user_favorite_exercises (user_id, created_at desc);
