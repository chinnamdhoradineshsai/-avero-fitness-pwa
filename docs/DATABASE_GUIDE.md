# AVERO Database Guide

AVERO uses Supabase PostgreSQL with Row Level Security (RLS) enabled on every table.

## Tables

| Table | Purpose | Primary Ownership Column |
| :--- | :--- | :--- |
| `public.user_profiles` | Name, experience, activity focus, equipment, owned basic items, mobility comfort, activity preference, safety status, onboarding status | `user_id` (`auth.users.id`) |
| `public.user_preferences` | Daily step goal, daily exercise availability, plan duration/dates/status, walking toggle, reminder settings | `user_id` (`auth.users.id`) |
| `public.workout_history` | Completed workout sessions (`day_name`, `focus`, `duration_minutes`, `exercises`, `completion_status`, `completed_at`) | `user_id` (`auth.users.id`) |
| `public.saved_exercise_preferences` | User-saved YouTube demonstration links per exercise | `user_id` (`auth.users.id`) |
| `public.walking_logs` | Daily manual step entries keyed by `(user_id, log_date)` | `user_id` (`auth.users.id`) |
| `public.user_achievements` | Genuine unlocked achievement timestamps keyed by `(user_id, achievement_id)` | `user_id` (`auth.users.id`) |
| `public.calendar_schedule_overrides` | Smart Calendar date reschedules and custom day overrides | `user_id` (`auth.users.id`) |
| `public.user_favorite_exercises` | Saved favorite exercise IDs per user | `user_id` (`auth.users.id`) |
| `public.music_shortcuts` | Categorized user workout music/playlist URLs | `user_id` (`auth.users.id`) |
| `public.energy_checkins` | Optional pre-workout energy check-ins | `user_id` (`auth.users.id`) |
| `public.custom_routines` | Custom Workout Builder exercise routines and sequences | `user_id` (`auth.users.id`) |
| `public.workout_journal` | Private post-workout reflections (enjoyed, challenging, next time) | `user_id` (`auth.users.id`) |
| `public.exercise_performance_logs` | Set/rep/timed/rest/difficulty performance records per exercise | `user_id` (`auth.users.id`) |
| `public.nutrition_preferences` | Dietary style, allergies, dislikes, hydration reminders | `user_id` (`auth.users.id`) |
| `public.food_journal_entries` | Optional food reflection journal entries | `user_id` (`auth.users.id`) |
| `public.hydration_logs` | Daily water intake glass logs keyed by `(user_id, log_date)` | `user_id` (`auth.users.id`) |
| `public.exercise_categories` | Shared read-only movement categories catalog (`023`) | Read-only catalog (`SELECT` only) |
| `public.exercise_catalog` | Shared read-only exercise directory catalog (`024`) | Read-only catalog (`SELECT` only) |
| `public.exercise_videos` | Shared read-only tutorial metadata registry (`025`) | Read-only catalog (`SELECT` only) |
| `public.user_workout_plans` | User-edited weekly workout schedules (`026`) | `user_id` (`auth.users.id`) |
| `public.workout_plan_items` | Ordered per-day warm-up, main & cool-down items (`027`) | `user_id` (`auth.users.id`) |
| `public.experience_reviews` | Monthly & halfway readiness review records (`028`) | `user_id` (`auth.users.id`) |
| `public.plan_review_history` | Historical plan review audit entries (`029`) | `user_id` (`auth.users.id`) |
| `public.saved_exercise_alternatives` | User-saved preferred replacement pairs (`030`) | `user_id` (`auth.users.id`) |
| `public.daily_exercise_completions` | Per-date individual exercise completion checkboxes keyed by `(user_id, workout_date, exercise_id)` (`035`) | `user_id` (`auth.users.id`) |

## Migration Execution Order

Run all scripts inside `database/` in Supabase's **SQL Editor** in this order:

1. `database/migrations/001_create_user_profiles.sql`
2. `database/migrations/002_create_user_preferences.sql`
3. `database/migrations/003_create_workout_history.sql`
4. `database/migrations/004_create_saved_exercise_preferences.sql`
5. `database/migrations/005_add_stage5_plan_walking_reminders.sql`
6. `database/migrations/006_create_walking_logs.sql`
7. `database/migrations/007_add_workout_details_and_achievements.sql`
8. `database/migrations/008_add_stage8_personalization.sql`
9. `database/migrations/009_add_completion_experience.sql`
10. `database/migrations/010_create_calendar_schedule_overrides.sql`
11. `database/migrations/011_create_favorite_exercises.sql`
12. `database/migrations/012_add_rest_timer_preferences.sql`
13. `database/migrations/013_create_music_shortcuts.sql`
14. `database/migrations/014_create_energy_checkins.sql`
15. `database/migrations/015_create_custom_routines.sql`
16. `database/migrations/016_create_workout_journal.sql`
17. `database/migrations/017_add_dashboard_layout_preferences.sql`
18. `database/migrations/018_create_exercise_performance_logs.sql`
19. `database/migrations/019_add_gym_mode_and_device_prefs.sql`
20. `database/migrations/020_extend_duration_and_walking_target.sql`
21. `database/migrations/021_stage13_walking_and_nutrition.sql`
22. `database/migrations/022_update_default_theme_avero_lime.sql`
23. `database/migrations/023_create_exercise_categories.sql`
24. `database/migrations/024_create_exercise_catalog.sql`
25. `database/migrations/025_create_exercise_videos.sql`
26. `database/migrations/026_create_user_workout_plans.sql`
27. `database/migrations/027_create_workout_plan_items.sql`
28. `database/migrations/028_create_experience_reviews.sql`
29. `database/migrations/029_create_plan_review_history.sql`
30. `database/migrations/030_create_saved_exercise_alternatives.sql`
31. `database/migrations/031_add_mobility_activity_prefs.sql`
32. `database/migrations/032_add_notification_settings.sql`
33. `database/migrations/033_add_gender_age_and_character_prefs.sql`
34. `database/migrations/034_add_extended_ui_and_account_prefs.sql`
35. `database/migrations/035_create_daily_exercise_completions.sql`
36. `database/functions/updated_at_trigger.sql`
37. `database/policies/rls_policies.sql`

## Row Level Security (RLS) & Account Deletion

- Private user tables enforce `auth.uid() = user_id` for `SELECT`, `INSERT`, and `DELETE` (and `UPDATE` where mutable).
- Shared reference tables (`exercise_categories`, `exercise_catalog`, `exercise_videos`) allow read-only `SELECT` and disallow user mutations.
- **Secure Account Deletion Requirement:** From the frontend, AVERO can safely delete a signed-in user's application rows across all 22 user-owned RLS-protected tables and sign them out. Permanently deleting the user's authentication record in `auth.users` **must** be performed by a server-side **Supabase Edge Function** using `supabase.auth.admin.deleteUser(userId)` with the `SUPABASE_SERVICE_ROLE_KEY` stored exclusively on the server (never in browser JavaScript).
