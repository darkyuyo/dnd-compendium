-- Schema for the D&D compendium on Supabase.
-- Run once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- Safe to re-run.

-- ─── Tables (same shape as the old Neon database) ─────────

create table if not exists public.users (
  id text primary key,
  email text unique not null,
  name text not null,
  password_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.characters (
  id text primary key,
  user_id text not null references public.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create index if not exists characters_user_id_idx
  on public.characters(user_id, updated_at desc);

create table if not exists public.maps (
  id text primary key,
  user_id text not null references public.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create index if not exists maps_user_id_idx
  on public.maps(user_id, updated_at desc);

-- The app talks to the database only from the server, with the service
-- role key. RLS on with no policies blocks the public anon key entirely.
alter table public.users enable row level security;
alter table public.characters enable row level security;
alter table public.maps enable row level security;

-- Explicit grants: only the server role may use these tables, even if the
-- project was created with "Grant API access to new tables" turned off.
revoke all on table public.users, public.characters, public.maps from anon, authenticated;
grant select, insert, update, delete on table public.users, public.characters, public.maps
  to service_role;

-- ─── Storage buckets for images ───────────────────────────
-- Public read (files live under unguessable UUID paths); writes only
-- through the server or a signed upload URL it hands out.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('map-images', 'map-images', true, 20971520,
   array['image/png', 'image/jpeg', 'image/webp', 'image/gif']),
  ('character-photos', 'character-photos', true, 5242880,
   array['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
