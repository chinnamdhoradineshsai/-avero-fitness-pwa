-- ============================================================================
-- Migration 009: Add Task Completion Celebration & Per-Event Sound columns
-- Note: Uploaded popup images remain private in client IndexedDB and are
-- never automatically uploaded to Supabase.
-- ============================================================================

alter table public.user_preferences
  add column if not exists popup_style text not null default 'emerald_celebration',
  add column if not exists popup_readability integer not null default 75
    check (popup_readability between 40 and 90),
  add column if not exists sound_same_for_all boolean not null default false,
  add column if not exists sound_exercise text not null default 'soft_chime',
  add column if not exists sound_workout text not null default 'celebration',
  add column if not exists sound_walking text not null default 'double_pop',
  add column if not exists sound_daily_goal text not null default 'success_bell';

