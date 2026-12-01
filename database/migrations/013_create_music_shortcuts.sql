-- ============================================================================
-- Migration 013: Workout Music Shortcuts (Stage 10 Feature 6)
-- Stores categorized user music/playlist URLs with strict RLS ownership.
-- ============================================================================

create table if not exists public.music_shortcuts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  shortcut_id text not null,
  title text not null,
  category text not null default 'General',
  url text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, shortcut_id)
);

create index if not exists idx_music_shortcuts_user
  on public.music_shortcuts (user_id, updated_at desc);
