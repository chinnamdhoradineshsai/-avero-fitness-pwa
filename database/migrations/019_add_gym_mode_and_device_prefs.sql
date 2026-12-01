-- ============================================================================
-- Migration 019: Dedicated Gym Mode & Device Integration Prefs (Stage 11 F4 & F5)
-- Stores user's active Home vs Gym training mode and optional opt-in device sync flags.
-- ============================================================================

alter table public.user_profiles
  add column if not exists training_environment text not null default 'home'
    check (training_environment in ('home', 'gym'));

alter table public.user_preferences
  add column if not exists device_integration_prefs jsonb not null default '{}'::jsonb;
