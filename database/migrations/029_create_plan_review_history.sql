-- ============================================================================
-- Migration 029: Plan Review & Adaptation Audit History (Private, RLS)
-- ============================================================================

create table if not exists public.plan_review_history (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  review_type text not null default 'manual',
  decision text not null default 'keep',
  previous_level text not null default 'Beginner',
  selected_level text not null default 'Beginner',
  answers_json jsonb not null default '{}'::jsonb,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_plan_review_history_user on public.plan_review_history(user_id);
