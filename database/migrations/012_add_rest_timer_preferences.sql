-- ============================================================================
-- Migration 012: Smart Rest Timer Preferences (Stage 10 Feature 3)
-- Stores user-configurable rest timer duration, auto-offer toggle, sound & haptic prefs.
-- ============================================================================

alter table public.user_preferences
  add column if not exists default_rest_seconds integer not null default 60
    check (default_rest_seconds between 15 and 300),
  add column if not exists rest_timer_auto_offer boolean not null default true,
  add column if not exists rest_timer_sound boolean not null default true,
  add column if not exists rest_timer_vibration boolean not null default true;
