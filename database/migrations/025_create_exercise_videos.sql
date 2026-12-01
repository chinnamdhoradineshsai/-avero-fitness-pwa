-- ============================================================================
-- Migration 025: Shared Read-Only Curated Exercise Tutorial Registry
-- ============================================================================

create table if not exists public.exercise_videos (
  exercise_id text primary key references public.exercise_catalog(id) on delete cascade,
  video_title text not null,
  channel_name text not null default '',
  video_url text,
  youtube_search_url text not null default '',
  status text not null default 'unverified',
  updated_at timestamptz not null default now()
);
