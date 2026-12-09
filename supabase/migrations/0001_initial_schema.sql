-- 0001_initial_schema.sql
--
-- Core schema for TinyWorld: the shared pixel canvas.
--
-- Tables:
--   worlds        - one or more pixel worlds (currently a single public world)
--   profiles      - user identities (guest or registered)
--   pixels        - placed pixels (one row per cell; last write wins)
--   pixel_events  - append-only log of placement events (activity feed source)
--   user_stats    - per-user contribution aggregates (leaderboard, cooldown)
--
-- Design notes:
--   * pixels has a unique constraint on (world_id, x, y) so a cell always
--     holds exactly one pixel. Concurrent placements to the same cell are
--     resolved atomically by the place_pixel RPC (last write wins).
--   * Direct client writes to pixels/pixel_events/user_stats are blocked by
--     Row Level Security; all mutations go through SECURITY DEFINER RPCs.
--   * cooldown_seconds on worlds makes the placement cooldown configurable.

-- ---------------------------------------------------------------------------
-- worlds
-- ---------------------------------------------------------------------------
create table worlds (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'TinyWorld',
  width integer not null default 256 check (width > 0 and width <= 4096),
  height integer not null default 256 check (height > 0 and height <= 4096),
  cooldown_seconds integer not null default 30 check (cooldown_seconds >= 0),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text,
  avatar_url text,
  is_guest boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- pixels
-- ---------------------------------------------------------------------------
create table pixels (
  id uuid primary key default gen_random_uuid(),
  world_id uuid not null references worlds(id) on delete cascade,
  x integer not null,
  y integer not null,
  color text not null check (color ~ '^#[0-9a-fA-F]{6}$'),
  user_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (world_id, x, y)
);

create index pixels_world_id_created_at_idx on pixels(world_id, created_at desc);
create index pixels_user_id_idx on pixels(user_id);
create index pixels_world_id_x_y_idx on pixels(world_id, x, y);

-- ---------------------------------------------------------------------------
-- pixel_events (append-only placement log, feeds the activity view)
-- ---------------------------------------------------------------------------
create table pixel_events (
  id uuid primary key default gen_random_uuid(),
  world_id uuid not null references worlds(id) on delete cascade,
  pixel_id uuid not null references pixels(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  action text not null default 'placed' check (action in ('placed')),
  created_at timestamptz not null default now()
);

create index pixel_events_world_id_created_at_idx on pixel_events(world_id, created_at desc);
create index pixel_events_user_id_idx on pixel_events(user_id);

-- ---------------------------------------------------------------------------
-- user_stats (contribution aggregates, powers the leaderboard and cooldown)
-- ---------------------------------------------------------------------------
create table user_stats (
  user_id uuid primary key references profiles(id) on delete cascade,
  total_pixels integer not null default 0,
  last_placed_at timestamptz,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Seed the single public world
-- ---------------------------------------------------------------------------
insert into worlds (id, name, width, height, cooldown_seconds)
values ('00000000-0000-0000-0000-000000000001', 'TinyWorld', 256, 256, 30)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table worlds enable row level security;
alter table profiles enable row level security;
alter table pixels enable row level security;
alter table pixel_events enable row level security;
alter table user_stats enable row level security;

-- Worlds: readable by everyone.
create policy worlds_select_all on worlds
  for select using (true);

-- Profiles: readable by everyone; insert/update only your own row.
create policy profiles_select_all on profiles
  for select using (true);
create policy profiles_insert_own on profiles
  for insert with check (auth.uid() = id);
create policy profiles_update_own on profiles
  for update using (auth.uid() = id);

-- Pixels: readable by everyone. Direct client inserts are NOT permitted --
-- placements must go through the place_pixel RPC (security definer).
create policy pixels_select_all on pixels
  for select using (true);

-- Pixel events: readable by everyone (activity feed). Inserts via RPC only.
create policy pixel_events_select_all on pixel_events
  for select using (true);

-- User stats: readable by everyone (leaderboard). Writes via RPC only.
create policy user_stats_select_all on user_stats
  for select using (true);

-- ---------------------------------------------------------------------------
-- Comments
-- ---------------------------------------------------------------------------
comment on table worlds is 'One or more pixel worlds (currently a single public world).';
comment on table profiles is 'User identities: guest or registered via Supabase Auth.';
comment on table pixels is 'Placed pixels. One row per (world, x, y) cell.';
comment on table pixel_events is 'Append-only log of placement events.';
comment on table user_stats is 'Per-user contribution aggregates.';
comment on column worlds.cooldown_seconds is 'Minimum seconds between pixel placements per user (configurable).';
