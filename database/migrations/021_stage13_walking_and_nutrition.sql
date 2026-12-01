-- ============================================================================
-- Migration 021: Stage 13 Smart Walking Metadata & AVERO Nutrition Tables
-- Extends walking_logs with source/duration/distance & adds RLS-protected
-- nutrition_preferences, food_journal_entries, and hydration_logs.
-- ============================================================================

alter table public.walking_logs
  add column if not exists tracking_source text not null default 'manual'
    check (tracking_source in ('manual', 'automatic', 'session', 'mixed')),
  add column if not exists duration_minutes integer not null default 0
    check (duration_minutes between 0 and 1440),
  add column if not exists distance_km numeric(6, 2) not null default 0
    check (distance_km between 0 and 300),
  add column if not exists walking_sessions jsonb not null default '[]'::jsonb,
  add column if not exists last_synced_at timestamptz;

create table if not exists public.nutrition_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  diet_type text not null default 'no_preference'
    check (diet_type in ('no_preference', 'vegetarian', 'non_vegetarian', 'eggetarian', 'vegan')),
  allergies text[] not null default '{}',
  disliked_foods text[] not null default '{}',
  cultural_notes text not null default '',
  hydration_reminder_enabled boolean not null default false,
  hydration_interval_minutes integer not null default 90
    check (hydration_interval_minutes between 30 and 360),
  updated_at timestamptz not null default now()
);

create table if not exists public.food_journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  entry_id text not null,
  entry_date date not null,
  meal_slot text not null default 'Breakfast'
    check (meal_slot in ('Breakfast', 'Lunch', 'Evening Snack', 'Dinner', 'General')),
  food_description text not null,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, entry_id)
);

create index if not exists idx_food_journal_user_date
  on public.food_journal_entries (user_id, entry_date desc);

create table if not exists public.hydration_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  log_date date not null,
  glasses_count integer not null default 0 check (glasses_count between 0 and 40),
  notes text not null default '',
  updated_at timestamptz not null default now(),
  unique (user_id, log_date)
);

create index if not exists idx_hydration_logs_user_date
  on public.hydration_logs (user_id, log_date desc);
