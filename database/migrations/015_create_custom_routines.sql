-- ============================================================================
-- Migration 015: Custom Workout Builder Routines (Stage 10 Feature 8)
-- Stores user-created custom workout routines and exercise sequences with RLS.
-- ============================================================================

create table if not exists public.custom_routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  routine_id text not null,
  name text not null,
  target_duration integer not null default 30
    check (target_duration in (15, 20, 30, 45, 60)),
  exercises jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, routine_id)
);

create index if not exists idx_custom_routines_user
  on public.custom_routines (user_id, updated_at desc);
