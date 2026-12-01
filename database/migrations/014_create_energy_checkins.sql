-- ============================================================================
-- Migration 014: Daily Energy Check-In History (Stage 10 Feature 7)
-- Optional non-medical pre-workout energy check-ins with strict RLS ownership.
-- ============================================================================

create table if not exists public.energy_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  checkin_id text not null,
  checkin_date date not null,
  mood_level text not null
    check (mood_level in (
      'Energetic',
      'Feeling normal',
      'A little tired',
      'Need a lighter activity',
      'Prefer to rest'
    )),
  suggestion_shown text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, checkin_id)
);

create index if not exists idx_energy_checkins_user_date
  on public.energy_checkins (user_id, created_at desc);
