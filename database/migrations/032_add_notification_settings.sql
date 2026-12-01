-- ============================================================================
-- Migration 032: Add Rich Daily Notification Settings Column (JSONB)
-- ============================================================================

alter table public.user_preferences
  add column if not exists notification_settings jsonb not null default '{}'::jsonb;
