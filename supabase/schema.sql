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

-- ─── Online game tables ───────────────────────────────────
-- One DM, many players. Only the server reads and writes these; browsers get
-- a filtered view from /api/tables/[id] and a "version changed" broadcast.

create table if not exists public.game_tables (
  id text primary key,
  dm_id text not null references public.users(id) on delete cascade,
  name text not null,
  join_code text unique not null,
  -- Secret Realtime topic. Rotated when a player is removed.
  channel text not null,
  version bigint not null default 0,
  active_scene_id text,
  created_at timestamptz not null default now()
);
create index if not exists game_tables_dm_id_idx on public.game_tables(dm_id);

create table if not exists public.game_members (
  id text primary key,
  table_id text not null references public.game_tables(id) on delete cascade,
  user_id text not null references public.users(id) on delete cascade,
  character_id text references public.characters(id) on delete set null,
  joined_at timestamptz not null default now(),
  unique (table_id, user_id)
);
create index if not exists game_members_user_id_idx on public.game_members(user_id);

create table if not exists public.game_scenes (
  id text primary key,
  table_id text not null references public.game_tables(id) on delete cascade,
  name text not null,
  width integer not null,
  height integer not null,
  grid jsonb not null,
  fog_zones jsonb not null default '[]'::jsonb,
  -- Objects in the private bucket: the full map, and the copy with the
  -- hidden zones painted black that players receive.
  image_path text not null,
  player_image_path text not null,
  created_at timestamptz not null default now()
);
create index if not exists game_scenes_table_id_idx on public.game_scenes(table_id);

-- One row per token, so two people moving at once never overwrite each other.
create table if not exists public.game_tokens (
  id text primary key,
  table_id text not null references public.game_tables(id) on delete cascade,
  scene_id text not null references public.game_scenes(id) on delete cascade,
  -- Set only on player characters.
  member_id text references public.game_members(id) on delete cascade,
  x integer not null,
  y integer not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  unique (scene_id, member_id)
);
create index if not exists game_tokens_table_id_idx on public.game_tokens(table_id);

create or replace function public.bump_game_table(p_id text)
returns bigint language sql set search_path = '' as $$
  update public.game_tables set version = version + 1 where id = p_id returning version;
$$;

alter table public.game_tables enable row level security;
alter table public.game_members enable row level security;
alter table public.game_scenes enable row level security;
alter table public.game_tokens enable row level security;

revoke all on table public.game_tables, public.game_members, public.game_scenes,
  public.game_tokens from anon, authenticated;
grant select, insert, update, delete on table public.game_tables, public.game_members,
  public.game_scenes, public.game_tokens to service_role;
revoke all on function public.bump_game_table(text) from public, anon, authenticated;
grant execute on function public.bump_game_table(text) to service_role;

-- Private: files are reached only through short-lived signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('table-images', 'table-images', false, 20971520, array['image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Areas and strokes drawn over a scene. Temporary ones carry an expiry.
create table if not exists public.game_drawings (
  id text primary key,
  table_id text not null references public.game_tables(id) on delete cascade,
  scene_id text not null references public.game_scenes(id) on delete cascade,
  -- Player who drew it; null for the DM.
  member_id text references public.game_members(id) on delete cascade,
  data jsonb not null,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists game_drawings_table_id_idx on public.game_drawings(table_id);
alter table public.game_drawings enable row level security;
revoke all on table public.game_drawings from anon, authenticated;
grant select, insert, update, delete on table public.game_drawings to service_role;

-- Turn order of the fight on a scene; one per game table. `rev` changes on
-- every write, so two people rolling at once never overwrite each other.
create table if not exists public.game_combats (
  table_id text primary key references public.game_tables(id) on delete cascade,
  scene_id text not null references public.game_scenes(id) on delete cascade,
  data jsonb not null,
  rev bigint not null
);
alter table public.game_combats enable row level security;
revoke all on table public.game_combats from anon, authenticated;
grant select, insert, update, delete on table public.game_combats to service_role;

-- Dice history. Only the server rolls, so results can't be made up.
create table if not exists public.game_rolls (
  id bigint generated always as identity primary key,
  table_id text not null references public.game_tables(id) on delete cascade,
  data jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists game_rolls_table_id_idx on public.game_rolls(table_id, id desc);
alter table public.game_rolls enable row level security;
revoke all on table public.game_rolls from anon, authenticated;
grant select, insert, update, delete on table public.game_rolls to service_role;

-- ─── Adventure books ──────────────────────────────────────
-- Book attached to a table, if any: a folder of the bucket below.
alter table public.game_tables add column if not exists adventure_slug text;

-- Private: texts, maps and portraits full of secrets, filled by
-- `npm run adventures:publish`. Only the server reads them.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('adventures', 'adventures', false, 20971520,
  array['image/webp', 'application/json', 'text/plain'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- What an account may do besides using the site. The admin manages the rest
-- at /admin; the first admin is set by hand:
--   update public.users set is_admin = true where email = '...';
alter table public.users add column if not exists is_admin boolean not null default false;
alter table public.users add column if not exists can_use_adventures boolean not null default false;

-- Make the API see the new columns right away.
notify pgrst, 'reload schema';
