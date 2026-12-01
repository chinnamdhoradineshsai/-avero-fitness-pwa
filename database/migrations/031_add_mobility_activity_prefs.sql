-- ============================================================================
-- Migration 031: Add Mobility Comfort & Activity Preference Fields
-- ============================================================================

alter table public.user_profiles
  add column if not exists mobility_comfort text not null default 'Comfortable with full movement',
  add column if not exists activity_preference text not null default 'Balanced strength & mobility';
