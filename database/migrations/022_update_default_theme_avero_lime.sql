-- ============================================================================
-- Migration 022: Update default color_theme to AVERO Studio (Neon Lime)
-- ============================================================================

alter table public.user_preferences
  alter column color_theme set default 'avero_lime';
