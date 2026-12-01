-- ============================================================================
-- Migration 017: Customizable Dashboard Layout Preferences (Stage 10 Feature 10)
-- Stores dashboard card ordering and hidden-card toggles on user_preferences.
-- ============================================================================

alter table public.user_preferences
  add column if not exists dashboard_card_order text[] not null default '{}',
  add column if not exists dashboard_hidden_cards text[] not null default '{}';
