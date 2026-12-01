-- ============================================================================
-- Migration 024: Shared Read-Only Exercise Catalog
-- ============================================================================

create table if not exists public.exercise_catalog (
  id text primary key,
  name text not null,
  category_id text references public.exercise_categories(id) on delete set null,
  workout_focus text not null,
  muscle_group_category text not null,
  target_muscle_group text not null,
  equipment_tier text not null,
  difficulty text not null,
  environment text not null default 'both',
  sets_default integer not null default 3,
  reps_default text not null default '10-12',
  rest_seconds integer not null default 45,
  instructions_json jsonb not null default '[]'::jsonb,
  form_cues text not null default '',
  safety_notes text not null default '',
  easier_variation text not null default '',
  progression_variation text not null default '',
  stretch_roles text[] not null default '{}',
  illustration_tag text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_exercise_catalog_category on public.exercise_catalog(category_id);
create index if not exists idx_exercise_catalog_group on public.exercise_catalog(muscle_group_category);
