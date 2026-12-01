-- ============================================================================
-- Migration 034: Extended Appearance, Sound & Device Preferences Backup Column
-- ============================================================================

alter table public.user_preferences
  add column if not exists ui_preferences jsonb not null default '{}'::jsonb;
