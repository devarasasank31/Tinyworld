-- 0002_world_snapshots.sql
--
-- Dated snapshots of the canvas, powering the World History feature.
--
-- Strategy: snapshots are taken on demand (or on a schedule) and store a
-- compact JSONB map of "x,y" -> color for the cells occupied at that moment.
-- We do NOT snapshot on every placement -- that would duplicate the entire
-- canvas 65k+ times. Instead, the event table (pixel_events) is the source
-- of truth for recent history, and snapshots provide cheap, periodic
-- checkpoints for exploring earlier world states.
--
-- Restoring/replaying a snapshot is a server-side, authorized operation.

create table world_snapshots (
  id uuid primary key default gen_random_uuid(),
  world_id uuid not null references worlds(id) on delete cascade,
  snapshot_data jsonb not null default '{}'::jsonb,
  pixel_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index world_snapshots_world_id_created_at_idx
  on world_snapshots(world_id, created_at desc);

alter table world_snapshots enable row level security;

create policy world_snapshots_select_all on world_snapshots
  for select using (true);

-- Snapshots are created exclusively through the server-side
-- create_world_snapshot RPC (security definer); clients cannot insert
-- directly.

comment on table world_snapshots is 'Dated snapshots of the canvas for the world history feature.';
comment on column world_snapshots.snapshot_data is 'JSONB map of "x,y" -> hex color for occupied cells at snapshot time.';
comment on column world_snapshots.pixel_count is 'Number of occupied pixels when the snapshot was taken.';
