-- ============================================================================
-- AVERO — Database Functions & Triggers
-- Automatically maintains updated_at timestamps on row updates.
-- ============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_profiles_updated_at on public.user_profiles;
create trigger trg_user_profiles_updated_at
  before update on public.user_profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_user_preferences_updated_at on public.user_preferences;
create trigger trg_user_preferences_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

drop trigger if exists trg_saved_exercise_preferences_updated_at on public.saved_exercise_preferences;
create trigger trg_saved_exercise_preferences_updated_at
  before update on public.saved_exercise_preferences
  for each row execute function public.set_updated_at();

drop trigger if exists trg_walking_logs_updated_at on public.walking_logs;
create trigger trg_walking_logs_updated_at
  before update on public.walking_logs
  for each row execute function public.set_updated_at();

drop trigger if exists trg_calendar_schedule_overrides_updated_at on public.calendar_schedule_overrides;
create trigger trg_calendar_schedule_overrides_updated_at
  before update on public.calendar_schedule_overrides
  for each row execute function public.set_updated_at();

drop trigger if exists trg_music_shortcuts_updated_at on public.music_shortcuts;
create trigger trg_music_shortcuts_updated_at
  before update on public.music_shortcuts
  for each row execute function public.set_updated_at();

drop trigger if exists trg_custom_routines_updated_at on public.custom_routines;
create trigger trg_custom_routines_updated_at
  before update on public.custom_routines
  for each row execute function public.set_updated_at();

drop trigger if exists trg_workout_journal_updated_at on public.workout_journal;
create trigger trg_workout_journal_updated_at
  before update on public.workout_journal
  for each row execute function public.set_updated_at();

drop trigger if exists trg_exercise_performance_logs_updated_at on public.exercise_performance_logs;
create trigger trg_exercise_performance_logs_updated_at
  before update on public.exercise_performance_logs
  for each row execute function public.set_updated_at();

drop trigger if exists trg_nutrition_preferences_updated_at on public.nutrition_preferences;
create trigger trg_nutrition_preferences_updated_at
  before update on public.nutrition_preferences
  for each row execute function public.set_updated_at();

drop trigger if exists trg_food_journal_entries_updated_at on public.food_journal_entries;
create trigger trg_food_journal_entries_updated_at
  before update on public.food_journal_entries
  for each row execute function public.set_updated_at();

drop trigger if exists trg_hydration_logs_updated_at on public.hydration_logs;
create trigger trg_hydration_logs_updated_at
  before update on public.hydration_logs
  for each row execute function public.set_updated_at();

drop trigger if exists trg_exercise_categories_updated_at on public.exercise_categories;
create trigger trg_exercise_categories_updated_at
  before update on public.exercise_categories
  for each row execute function public.set_updated_at();

drop trigger if exists trg_exercise_catalog_updated_at on public.exercise_catalog;
create trigger trg_exercise_catalog_updated_at
  before update on public.exercise_catalog
  for each row execute function public.set_updated_at();

drop trigger if exists trg_exercise_videos_updated_at on public.exercise_videos;
create trigger trg_exercise_videos_updated_at
  before update on public.exercise_videos
  for each row execute function public.set_updated_at();

drop trigger if exists trg_user_workout_plans_updated_at on public.user_workout_plans;
create trigger trg_user_workout_plans_updated_at
  before update on public.user_workout_plans
  for each row execute function public.set_updated_at();

drop trigger if exists trg_workout_plan_items_updated_at on public.workout_plan_items;
create trigger trg_workout_plan_items_updated_at
  before update on public.workout_plan_items
  for each row execute function public.set_updated_at();

drop trigger if exists trg_experience_reviews_updated_at on public.experience_reviews;
create trigger trg_experience_reviews_updated_at
  before update on public.experience_reviews
  for each row execute function public.set_updated_at();

drop trigger if exists trg_plan_review_history_updated_at on public.plan_review_history;
create trigger trg_plan_review_history_updated_at
  before update on public.plan_review_history
  for each row execute function public.set_updated_at();

drop trigger if exists trg_saved_exercise_alternatives_updated_at on public.saved_exercise_alternatives;
create trigger trg_saved_exercise_alternatives_updated_at
  before update on public.saved_exercise_alternatives
  for each row execute function public.set_updated_at();

drop trigger if exists trg_daily_exercise_completions_updated_at on public.daily_exercise_completions;
create trigger trg_daily_exercise_completions_updated_at
  before update on public.daily_exercise_completions
  for each row execute function public.set_updated_at();


