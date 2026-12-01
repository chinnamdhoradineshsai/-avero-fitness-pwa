-- ============================================================================
-- Migration 020: Extend Workout Duration Targets Up to 5 Hours (300 min)
-- Updates CHECK constraints on preferences, calendar overrides, and routines.
-- ============================================================================

alter table public.user_preferences
  drop constraint if exists user_preferences_preferred_duration_check,
  add constraint user_preferences_preferred_duration_check
    check (preferred_duration between 15 and 300);

alter table public.user_preferences
  drop constraint if exists user_preferences_daily_step_target_check,
  add constraint user_preferences_daily_step_target_check
    check (daily_step_target between 1000 and 50000);

alter table public.calendar_schedule_overrides
  drop constraint if exists calendar_schedule_overrides_duration_minutes_check,
  add constraint calendar_schedule_overrides_duration_minutes_check
    check (duration_minutes = 0 or (duration_minutes between 15 and 300));

alter table public.custom_routines
  drop constraint if exists custom_routines_target_duration_check,
  add constraint custom_routines_target_duration_check
    check (target_duration between 15 and 300);
