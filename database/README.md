# AVERO Database Migrations & Setup

All database SQL files are separated by responsibility:

- `migrations/` — Numbered schema creation and alteration scripts.
- `functions/` — PostgreSQL trigger functions (`updated_at_trigger.sql`).
- `policies/` — Row Level Security (`rls_policies.sql`).

## Execution Order (Supabase SQL Editor)

Run the files in this exact sequence inside your Supabase project's **SQL Editor**:

1. `migrations/001_create_user_profiles.sql`
2. `migrations/002_create_user_preferences.sql`
3. `migrations/003_create_workout_history.sql`
4. `migrations/004_create_saved_exercise_preferences.sql`
5. `migrations/005_add_stage5_plan_walking_reminders.sql`
6. `migrations/006_create_walking_logs.sql`
7. `migrations/007_add_workout_details_and_achievements.sql`
8. `migrations/008_add_stage8_personalization.sql`
9. `migrations/009_add_completion_experience.sql`
10. `migrations/010_create_calendar_schedule_overrides.sql`
11. `migrations/011_create_favorite_exercises.sql`
12. `migrations/012_add_rest_timer_preferences.sql`
13. `migrations/013_create_music_shortcuts.sql`
14. `migrations/014_create_energy_checkins.sql`
15. `migrations/015_create_custom_routines.sql`
16. `migrations/016_create_workout_journal.sql`
17. `migrations/017_add_dashboard_layout_preferences.sql`
18. `migrations/018_create_exercise_performance_logs.sql`
19. `migrations/019_add_gym_mode_and_device_prefs.sql`
20. `migrations/020_extend_duration_and_walking_target.sql`
21. `migrations/021_stage13_walking_and_nutrition.sql`
22. `migrations/022_update_default_theme_avero_lime.sql`
23. `migrations/023_create_exercise_categories.sql`
24. `migrations/024_create_exercise_catalog.sql`
25. `migrations/025_create_exercise_videos.sql`
26. `migrations/026_create_user_workout_plans.sql`
27. `migrations/027_create_workout_plan_items.sql`
28. `migrations/028_create_experience_reviews.sql`
29. `migrations/029_create_plan_review_history.sql`
30. `migrations/030_create_saved_exercise_alternatives.sql`
31. `migrations/031_add_mobility_activity_prefs.sql`
32. `migrations/032_add_notification_settings.sql`
33. `migrations/033_add_gender_age_and_character_prefs.sql`
34. `migrations/034_add_extended_ui_and_account_prefs.sql`
35. `migrations/035_create_daily_exercise_completions.sql`
36. `functions/updated_at_trigger.sql`
37. `policies/rls_policies.sql`

> All scripts use `if not exists` / `drop ... if exists` guards so they can be re-run safely during setup.

