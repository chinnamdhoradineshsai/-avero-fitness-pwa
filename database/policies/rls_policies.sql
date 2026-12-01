-- ============================================================================
-- AVERO — Row Level Security (RLS) Policies
-- Ensures every authenticated user can only read and modify their own data.
-- ============================================================================

-- user_profiles
alter table public.user_profiles enable row level security;

drop policy if exists "Users can view their own profile" on public.user_profiles;
create policy "Users can view their own profile"
  on public.user_profiles for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own profile" on public.user_profiles;
create policy "Users can insert their own profile"
  on public.user_profiles for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own profile" on public.user_profiles;
create policy "Users can update their own profile"
  on public.user_profiles for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own profile" on public.user_profiles;
create policy "Users can delete their own profile"
  on public.user_profiles for delete
  using (auth.uid() = user_id);

-- user_preferences
alter table public.user_preferences enable row level security;

drop policy if exists "Users can view their own preferences" on public.user_preferences;
create policy "Users can view their own preferences"
  on public.user_preferences for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own preferences" on public.user_preferences;
create policy "Users can insert their own preferences"
  on public.user_preferences for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own preferences" on public.user_preferences;
create policy "Users can update their own preferences"
  on public.user_preferences for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own preferences" on public.user_preferences;
create policy "Users can delete their own preferences"
  on public.user_preferences for delete
  using (auth.uid() = user_id);

-- workout_history
alter table public.workout_history enable row level security;

drop policy if exists "Users can view their own workout history" on public.workout_history;
create policy "Users can view their own workout history"
  on public.workout_history for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own workout history" on public.workout_history;
create policy "Users can insert their own workout history"
  on public.workout_history for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own workout history" on public.workout_history;
create policy "Users can delete their own workout history"
  on public.workout_history for delete
  using (auth.uid() = user_id);

-- saved_exercise_preferences
alter table public.saved_exercise_preferences enable row level security;

drop policy if exists "Users can view their own exercise preferences" on public.saved_exercise_preferences;
create policy "Users can view their own exercise preferences"
  on public.saved_exercise_preferences for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own exercise preferences" on public.saved_exercise_preferences;
create policy "Users can insert their own exercise preferences"
  on public.saved_exercise_preferences for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own exercise preferences" on public.saved_exercise_preferences;
create policy "Users can update their own exercise preferences"
  on public.saved_exercise_preferences for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own exercise preferences" on public.saved_exercise_preferences;
create policy "Users can delete their own exercise preferences"
  on public.saved_exercise_preferences for delete
  using (auth.uid() = user_id);

-- walking_logs
alter table public.walking_logs enable row level security;

drop policy if exists "Users can view their own walking logs" on public.walking_logs;
create policy "Users can view their own walking logs"
  on public.walking_logs for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own walking logs" on public.walking_logs;
create policy "Users can insert their own walking logs"
  on public.walking_logs for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own walking logs" on public.walking_logs;
create policy "Users can update their own walking logs"
  on public.walking_logs for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own walking logs" on public.walking_logs;
create policy "Users can delete their own walking logs"
  on public.walking_logs for delete
  using (auth.uid() = user_id);


-- user_achievements
alter table public.user_achievements enable row level security;

drop policy if exists "Users can view their own achievements" on public.user_achievements;
create policy "Users can view their own achievements"
  on public.user_achievements for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own achievements" on public.user_achievements;
create policy "Users can insert their own achievements"
  on public.user_achievements for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own achievements" on public.user_achievements;
create policy "Users can delete their own achievements"
  on public.user_achievements for delete
  using (auth.uid() = user_id);

-- calendar_schedule_overrides
alter table public.calendar_schedule_overrides enable row level security;

drop policy if exists "Users can view their own schedule overrides" on public.calendar_schedule_overrides;
create policy "Users can view their own schedule overrides"
  on public.calendar_schedule_overrides for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own schedule overrides" on public.calendar_schedule_overrides;
create policy "Users can insert their own schedule overrides"
  on public.calendar_schedule_overrides for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own schedule overrides" on public.calendar_schedule_overrides;
create policy "Users can update their own schedule overrides"
  on public.calendar_schedule_overrides for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own schedule overrides" on public.calendar_schedule_overrides;
create policy "Users can delete their own schedule overrides"
  on public.calendar_schedule_overrides for delete
  using (auth.uid() = user_id);

-- user_favorite_exercises
alter table public.user_favorite_exercises enable row level security;

drop policy if exists "Users can view their own favorite exercises" on public.user_favorite_exercises;
create policy "Users can view their own favorite exercises"
  on public.user_favorite_exercises for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own favorite exercises" on public.user_favorite_exercises;
create policy "Users can insert their own favorite exercises"
  on public.user_favorite_exercises for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own favorite exercises" on public.user_favorite_exercises;
create policy "Users can delete their own favorite exercises"
  on public.user_favorite_exercises for delete
  using (auth.uid() = user_id);

-- music_shortcuts
alter table public.music_shortcuts enable row level security;

drop policy if exists "Users can view their own music shortcuts" on public.music_shortcuts;
create policy "Users can view their own music shortcuts"
  on public.music_shortcuts for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own music shortcuts" on public.music_shortcuts;
create policy "Users can insert their own music shortcuts"
  on public.music_shortcuts for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own music shortcuts" on public.music_shortcuts;
create policy "Users can update their own music shortcuts"
  on public.music_shortcuts for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own music shortcuts" on public.music_shortcuts;
create policy "Users can delete their own music shortcuts"
  on public.music_shortcuts for delete
  using (auth.uid() = user_id);

-- energy_checkins
alter table public.energy_checkins enable row level security;

drop policy if exists "Users can view their own energy checkins" on public.energy_checkins;
create policy "Users can view their own energy checkins"
  on public.energy_checkins for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own energy checkins" on public.energy_checkins;
create policy "Users can insert their own energy checkins"
  on public.energy_checkins for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own energy checkins" on public.energy_checkins;
create policy "Users can delete their own energy checkins"
  on public.energy_checkins for delete
  using (auth.uid() = user_id);

-- custom_routines
alter table public.custom_routines enable row level security;

drop policy if exists "Users can view their own custom routines" on public.custom_routines;
create policy "Users can view their own custom routines"
  on public.custom_routines for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own custom routines" on public.custom_routines;
create policy "Users can insert their own custom routines"
  on public.custom_routines for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own custom routines" on public.custom_routines;
create policy "Users can update their own custom routines"
  on public.custom_routines for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own custom routines" on public.custom_routines;
create policy "Users can delete their own custom routines"
  on public.custom_routines for delete
  using (auth.uid() = user_id);

-- workout_journal
alter table public.workout_journal enable row level security;

drop policy if exists "Users can view their own journal entries" on public.workout_journal;
create policy "Users can view their own journal entries"
  on public.workout_journal for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own journal entries" on public.workout_journal;
create policy "Users can insert their own journal entries"
  on public.workout_journal for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own journal entries" on public.workout_journal;
create policy "Users can update their own journal entries"
  on public.workout_journal for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own journal entries" on public.workout_journal;
create policy "Users can delete their own journal entries"
  on public.workout_journal for delete
  using (auth.uid() = user_id);

-- exercise_performance_logs
alter table public.exercise_performance_logs enable row level security;

drop policy if exists "Users can view their own performance logs" on public.exercise_performance_logs;
create policy "Users can view their own performance logs"
  on public.exercise_performance_logs for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own performance logs" on public.exercise_performance_logs;
create policy "Users can insert their own performance logs"
  on public.exercise_performance_logs for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own performance logs" on public.exercise_performance_logs;
create policy "Users can update their own performance logs"
  on public.exercise_performance_logs for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own performance logs" on public.exercise_performance_logs;
create policy "Users can delete their own performance logs"
  on public.exercise_performance_logs for delete
  using (auth.uid() = user_id);

-- nutrition_preferences
alter table public.nutrition_preferences enable row level security;

drop policy if exists "Users can view their own nutrition preferences" on public.nutrition_preferences;
create policy "Users can view their own nutrition preferences"
  on public.nutrition_preferences for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own nutrition preferences" on public.nutrition_preferences;
create policy "Users can insert their own nutrition preferences"
  on public.nutrition_preferences for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own nutrition preferences" on public.nutrition_preferences;
create policy "Users can update their own nutrition preferences"
  on public.nutrition_preferences for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own nutrition preferences" on public.nutrition_preferences;
create policy "Users can delete their own nutrition preferences"
  on public.nutrition_preferences for delete
  using (auth.uid() = user_id);

-- food_journal_entries
alter table public.food_journal_entries enable row level security;

drop policy if exists "Users can view their own food journal" on public.food_journal_entries;
create policy "Users can view their own food journal"
  on public.food_journal_entries for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own food journal" on public.food_journal_entries;
create policy "Users can insert their own food journal"
  on public.food_journal_entries for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own food journal" on public.food_journal_entries;
create policy "Users can update their own food journal"
  on public.food_journal_entries for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own food journal" on public.food_journal_entries;
create policy "Users can delete their own food journal"
  on public.food_journal_entries for delete
  using (auth.uid() = user_id);

-- hydration_logs
alter table public.hydration_logs enable row level security;

drop policy if exists "Users can view their own hydration logs" on public.hydration_logs;
create policy "Users can view their own hydration logs"
  on public.hydration_logs for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own hydration logs" on public.hydration_logs;
create policy "Users can insert their own hydration logs"
  on public.hydration_logs for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own hydration logs" on public.hydration_logs;
create policy "Users can update their own hydration logs"
  on public.hydration_logs for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own hydration logs" on public.hydration_logs;
create policy "Users can delete their own hydration logs"
  on public.hydration_logs for delete
  using (auth.uid() = user_id);

-- Shared Read-Only Catalog Tables (023-025)
alter table public.exercise_categories enable row level security;
drop policy if exists "Read-only exercise categories" on public.exercise_categories;
create policy "Read-only exercise categories"
  on public.exercise_categories for select
  to authenticated
  using (auth.uid() is not null);

alter table public.exercise_catalog enable row level security;
drop policy if exists "Read-only exercise catalog" on public.exercise_catalog;
create policy "Read-only exercise catalog"
  on public.exercise_catalog for select
  to authenticated
  using (auth.uid() is not null);

alter table public.exercise_videos enable row level security;
drop policy if exists "Read-only exercise videos" on public.exercise_videos;
create policy "Read-only exercise videos"
  on public.exercise_videos for select
  to authenticated
  using (auth.uid() is not null);

-- user_workout_plans (026)
alter table public.user_workout_plans enable row level security;
drop policy if exists "Users can view their own workout plans" on public.user_workout_plans;
create policy "Users can view their own workout plans"
  on public.user_workout_plans for select using (auth.uid() = user_id);
drop policy if exists "Users can insert their own workout plans" on public.user_workout_plans;
create policy "Users can insert their own workout plans"
  on public.user_workout_plans for insert with check (auth.uid() = user_id);
drop policy if exists "Users can update their own workout plans" on public.user_workout_plans;
create policy "Users can update their own workout plans"
  on public.user_workout_plans for update
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users can delete their own workout plans" on public.user_workout_plans;
create policy "Users can delete their own workout plans"
  on public.user_workout_plans for delete using (auth.uid() = user_id);

-- workout_plan_items (027)
alter table public.workout_plan_items enable row level security;
drop policy if exists "Users can view their own plan items" on public.workout_plan_items;
create policy "Users can view their own plan items"
  on public.workout_plan_items for select using (auth.uid() = user_id);
drop policy if exists "Users can insert their own plan items" on public.workout_plan_items;
create policy "Users can insert their own plan items"
  on public.workout_plan_items for insert with check (auth.uid() = user_id);
drop policy if exists "Users can update their own plan items" on public.workout_plan_items;
create policy "Users can update their own plan items"
  on public.workout_plan_items for update
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users can delete their own plan items" on public.workout_plan_items;
create policy "Users can delete their own plan items"
  on public.workout_plan_items for delete using (auth.uid() = user_id);

-- experience_reviews (028)
alter table public.experience_reviews enable row level security;
drop policy if exists "Users can view their own experience reviews" on public.experience_reviews;
create policy "Users can view their own experience reviews"
  on public.experience_reviews for select using (auth.uid() = user_id);
drop policy if exists "Users can insert their own experience reviews" on public.experience_reviews;
create policy "Users can insert their own experience reviews"
  on public.experience_reviews for insert with check (auth.uid() = user_id);
drop policy if exists "Users can update their own experience reviews" on public.experience_reviews;
create policy "Users can update their own experience reviews"
  on public.experience_reviews for update
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users can delete their own experience reviews" on public.experience_reviews;
create policy "Users can delete their own experience reviews"
  on public.experience_reviews for delete using (auth.uid() = user_id);

-- plan_review_history (029)
alter table public.plan_review_history enable row level security;
drop policy if exists "Users can view their own plan review history" on public.plan_review_history;
create policy "Users can view their own plan review history"
  on public.plan_review_history for select using (auth.uid() = user_id);
drop policy if exists "Users can insert their own plan review history" on public.plan_review_history;
create policy "Users can insert their own plan review history"
  on public.plan_review_history for insert with check (auth.uid() = user_id);
drop policy if exists "Users can delete their own plan review history" on public.plan_review_history;
create policy "Users can delete their own plan review history"
  on public.plan_review_history for delete using (auth.uid() = user_id);

-- saved_exercise_alternatives (030)
alter table public.saved_exercise_alternatives enable row level security;
drop policy if exists "Users can view their own saved alternatives" on public.saved_exercise_alternatives;
create policy "Users can view their own saved alternatives"
  on public.saved_exercise_alternatives for select using (auth.uid() = user_id);
drop policy if exists "Users can insert their own saved alternatives" on public.saved_exercise_alternatives;
create policy "Users can insert their own saved alternatives"
  on public.saved_exercise_alternatives for insert with check (auth.uid() = user_id);
drop policy if exists "Users can update their own saved alternatives" on public.saved_exercise_alternatives;
create policy "Users can update their own saved alternatives"
  on public.saved_exercise_alternatives for update
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users can delete their own saved alternatives" on public.saved_exercise_alternatives;
create policy "Users can delete their own saved alternatives"
  on public.saved_exercise_alternatives for delete using (auth.uid() = user_id);

-- daily_exercise_completions (035)
alter table public.daily_exercise_completions enable row level security;
drop policy if exists "Users can view their own daily exercise completions" on public.daily_exercise_completions;
create policy "Users can view their own daily exercise completions"
  on public.daily_exercise_completions for select using (auth.uid() = user_id);
drop policy if exists "Users can insert their own daily exercise completions" on public.daily_exercise_completions;
create policy "Users can insert their own daily exercise completions"
  on public.daily_exercise_completions for insert with check (auth.uid() = user_id);
drop policy if exists "Users can update their own daily exercise completions" on public.daily_exercise_completions;
create policy "Users can update their own daily exercise completions"
  on public.daily_exercise_completions for update
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users can delete their own daily exercise completions" on public.daily_exercise_completions;
create policy "Users can delete their own daily exercise completions"
  on public.daily_exercise_completions for delete using (auth.uid() = user_id);
