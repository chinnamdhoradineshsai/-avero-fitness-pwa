-- ============================================================================
-- Migration 001: Create user_profiles table
-- ============================================================================

create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  experience text not null default 'Beginner'
    check (experience in ('Beginner', 'Intermediate', 'Experienced')),
  activity_focus text[] not null default '{}',
  equipment text not null default 'No equipment'
    check (equipment in ('No equipment', 'Basic equipment', 'Full gym equipment')),
  owned_basic_equipment text[] not null default '{}',
  safety_status text not null default 'No known concerns'
    check (safety_status in ('No known concerns', 'Yes, I have a concern', 'Prefer not to say')),
  safety_acknowledged boolean not null default false,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

