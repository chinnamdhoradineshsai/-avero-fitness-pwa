-- ============================================================================
-- Migration 023: Shared Read-Only Exercise Categories Catalog
-- ============================================================================

create table if not exists public.exercise_categories (
  id text primary key,
  name text not null,
  description text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.exercise_categories (id, name, description, sort_order) values
  ('upper_body', 'Upper Body', 'Chest, back, shoulders, triceps, biceps, and posture', 1),
  ('lower_body', 'Lower Body', 'Quads, hamstrings, glutes, hips, calves, and balance', 2),
  ('core_stability', 'Core & Stability', 'Abdominal bracing, obliques, lower back stability, and single-leg control', 3),
  ('cardio_movement', 'Cardio & Movement', 'Low-impact aerobic movement, walking drills, marching, and rhythmic steps', 4),
  ('stretching_mobility', 'Stretching and Mobility', 'Before-workout warm-ups, between-activity mobility, cool-downs, and flexibility', 5)
on conflict (id) do update set
  name = excluded.name,
  description = excluded.description,
  sort_order = excluded.sort_order;
