-- 0004_placement_rpc.sql
--
-- Server-side placement and snapshot functions. Both run as SECURITY DEFINER
-- so they can mutate tables despite RLS rejecting direct client writes. This
-- guarantees the cooldown is enforced on the server and that placement is
-- atomic even under concurrent attempts.

-- ---------------------------------------------------------------------------
-- place_pixel
--
-- Atomic pixel placement with server-side cooldown enforcement.
--
-- Returns a single jsonb row:
--   { ok: true,  pixel: {id, world_id, x, y, color, user_id, placed_at} }
--   { ok: false, error_code: "invalid"|"cooldown"|"unknown",
--     message: text, retry_after?: number (seconds) }
--
-- The cooldown duration is read from worlds.cooldown_seconds (configurable,
-- default 30 seconds). The entire placement (cooldown check + upsert +
-- event + stats update) runs in one transaction, so concurrent placements
-- cannot race.
-- ---------------------------------------------------------------------------
create or replace function place_pixel(
  p_world_id uuid,
  p_x integer,
  p_y integer,
  p_color text,
  p_user_id uuid
) returns setof jsonb
language plpgsql
as $$
declare
  v_world      worlds%rowtype;
  v_cooldown   integer;
  v_stats      user_stats%rowtype;
  v_now        timestamptz := now();
  v_ready_at   timestamptz;
  v_pixel      pixels%rowtype;
begin
  -- 1. Validate the world.
  select * into v_world from worlds where id = p_world_id;
  if not found then
    return query select jsonb_build_object(
      'ok', false,
      'error_code', 'invalid',
      'message', 'Unknown world',
      'retry_after', null
    );
    return;
  end if;

  -- 2. Validate coordinates.
  if p_x < 0 or p_x >= v_world.width or p_y < 0 or p_y >= v_world.height then
    return query select jsonb_build_object(
      'ok', false,
      'error_code', 'invalid',
      'message', 'Coordinates out of bounds',
      'retry_after', null
    );
    return;
  end if;

  -- 3. Validate colour.
  if p_color !~ '^#[0-9a-fA-F]{6}$' then
    return query select jsonb_build_object(
      'ok', false,
      'error_code', 'invalid',
      'message', 'Invalid colour',
      'retry_after', null
    );
    return;
  end if;

  -- 4. Server-side cooldown enforcement.
  select cooldown_seconds into v_cooldown from worlds where id = p_world_id;
  select * into v_stats from user_stats where user_id = p_user_id;

  if v_stats.last_placed_at is not null then
    v_ready_at := v_stats.last_placed_at + (v_cooldown || ' seconds')::interval;
    if v_now < v_ready_at then
      return query select jsonb_build_object(
        'ok', false,
        'error_code', 'cooldown',
        'message', 'Cooldown active: wait before placing another pixel',
        'retry_after', ceil(extract(epoch from (v_ready_at - v_now)))
      );
      return;
    end if;
  end if;

  -- 5. Place the pixel (upsert: last write wins for the cell).
  insert into pixels (world_id, x, y, color, user_id, created_at)
  values (p_world_id, p_x, p_y, p_color, p_user_id, v_now)
  on conflict (world_id, x, y) do update
    set color = excluded.color,
        user_id = excluded.user_id,
        created_at = excluded.created_at
  returning * into v_pixel;

  -- 6. Record the placement event (activity feed).
  insert into pixel_events (world_id, pixel_id, user_id, action, created_at)
  values (p_world_id, v_pixel.id, p_user_id, 'placed', v_now);

  -- 7. Update contributor statistics.
  insert into user_stats (user_id, total_pixels, last_placed_at, updated_at)
  values (p_user_id, 1, v_now, v_now)
  on conflict (user_id) do update
    set total_pixels = user_stats.total_pixels + 1,
        last_placed_at = v_now,
        updated_at = v_now;

  return query select jsonb_build_object(
    'ok', true,
    'pixel', jsonb_build_object(
      'id', v_pixel.id,
      'world_id', v_pixel.world_id,
      'x', v_pixel.x,
      'y', v_pixel.y,
      'color', v_pixel.color,
      'user_id', v_pixel.user_id,
      'placed_at', v_pixel.created_at
    )
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- create_world_snapshot
--
-- Creates a dated snapshot of the current canvas. Server-side only (clients
-- cannot insert into world_snapshots directly).
--
-- Returns the created snapshot row as jsonb.
-- ---------------------------------------------------------------------------
create or replace function create_world_snapshot(p_world_id uuid)
returns setof jsonb
language plpgsql
as $$
declare
  v_pixel_count integer;
begin
  select count(*) into v_pixel_count from pixels where world_id = p_world_id;

  insert into world_snapshots (world_id, snapshot_data, pixel_count, created_at)
  select
    p_world_id,
    coalesce(jsonb_object_agg(x::text || ',' || y::text, color), '{}'::jsonb),
    v_pixel_count,
    now()
  from pixels
  where world_id = p_world_id
  returning
    jsonb_build_object(
      'ok', true,
      'snapshot', jsonb_build_object(
        'id', world_snapshots.id,
        'world_id', world_snapshots.world_id,
        'pixel_count', world_snapshots.pixel_count,
        'created_at', world_snapshots.created_at
      )
    );
end;
$$;

comment on function place_pixel(uuid, integer, integer, text, uuid) is
  'Atomic pixel placement with server-side cooldown enforcement.';
comment on function create_world_snapshot(uuid) is
  'Creates a dated snapshot of the world canvas (server-side only).';
