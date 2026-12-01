-- ============================================================================
-- Migration 033: Gender, Age Range & 3D Exercise Character Preferences
-- ============================================================================

alter table public.user_profiles
  add column if not exists age_range text not null default 'Prefer not to say',
  add column if not exists gender text not null default 'Prefer not to say';

alter table public.user_preferences
  add column if not exists preferred_character text not null default 'neutral',
  add column if not exists character_follows_gender boolean not null default true;
