-- ============================================================================
-- Migration 028: User Experience Reviews & Extended Preferences (Private, RLS)
-- ============================================================================

alter table public.user_profiles
  add column if not exists previous_experience text not null default 'Beginner';

alter table public.user_preferences
  add column if not exists monthly_review_status text not null default 'pending',
  add column if not exists halfway_review_status text not null default 'pending',
  add column if not exists last_review_date text not null default '',
  add column if not exists popup_accent_color text not null default '',
  add column if not exists checkbox_style text not null default 'neon_rounded',
  add column if not exists animations_enabled boolean not null default true;

create table if not exists public.experience_reviews (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  review_type text not null default 'manual',
  current_level text not null default 'Beginner',
  suggested_level text not null default 'Beginner',
  chosen_level text not null default 'Beginner',
  action_taken text not null default 'reviewed',
  readiness_answers jsonb not null default '{}'::jsonb,
  reviewed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_experience_reviews_user on public.experience_reviews(user_id);
