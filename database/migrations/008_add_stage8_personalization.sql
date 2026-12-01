-- ============================================================================
-- Migration 008: Add Stage 8 lightweight personalization & sound preferences
-- Note: Personal uploaded images remain private in client IndexedDB and are
-- never automatically uploaded to Supabase.
-- ============================================================================

alter table public.user_preferences
  add column if not exists appearance_mode text not null default 'dark'
    check (appearance_mode in ('dark', 'light', 'system')),
  add column if not exists color_theme text not null default 'midnight_emerald',
  add column if not exists custom_accent text not null default '',
  add column if not exists font_family text not null default 'system',
  add column if not exists text_size text not null default 'default'
    check (text_size in ('small', 'default', 'large')),
  add column if not exists dashboard_bg_preset text not null default 'none',
  add column if not exists sound_preset text not null default 'chime',
  add column if not exists sound_muted boolean not null default false,
  add column if not exists sound_volume integer not null default 70
    check (sound_volume between 0 and 100);

