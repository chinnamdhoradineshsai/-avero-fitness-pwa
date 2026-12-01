-- ============================================================================
-- Migration 026: User Editable Weekly Workout Plans (Private, RLS-Protected)
-- ============================================================================

create table if not exists public.user_workout_plans (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'AVERO Weekly Plan',
  experience_level text not null default 'Beginner',
  equipment_mode text not null default 'home',
  plan_json jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_user_workout_plans_user on public.user_workout_plans(user_id);
