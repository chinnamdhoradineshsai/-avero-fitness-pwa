-- ============================================================================
-- Migration 027: User Workout Plan Exercise Items & Order (Private, RLS)
-- ============================================================================

create table if not exists public.workout_plan_items (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id text not null references public.user_workout_plans(id) on delete cascade,
  day_of_week text not null,
  slot_type text not null default 'main' check (slot_type in ('warmup', 'main', 'cooldown')),
  exercise_id text not null,
  sort_order integer not null default 0,
  is_rest boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_workout_plan_items_user_plan on public.workout_plan_items(user_id, plan_id);
