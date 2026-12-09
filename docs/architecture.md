# TinyWorld Architecture

This document explains the data flow and realtime system of TinyWorld.

## Overview

TinyWorld is a single-page application (React + Vite) whose state centrepiece
is a shared HTML Canvas pixel grid. State is persisted in Supabase
PostgreSQL and broadcast between browser sessions via Supabase Realtime.

When no Supabase credentials are configured the application runs in local
development mode: state lives in browser `localStorage` and cross-tab updates
are simulated through the `storage` event. A banner states clearly that this
is **not** production multiplayer.

## Layers

```
┌─────────────────────────────────────────────┐
│               React UI (Vite)               │
│  Navbar · Canvas · Palette · Toolbar · Panels│
└──────────┬──────────────────────┬───────────┘
           │                      │
   Canvas events        Realtime / HTTP
           │                      │
┌────────▼────────┐      ┌───────▼────────┐
│  usePlacement   │─────▶│  worldService  │
│  (validation    │      │  (Supabase or  │
│   + duplicate   │      │   dev mode)    │
│    protection)  │      │                │
└──────────┬──────┘      └───────┬────────┘
           │                     │
           ▼                     ▼
    HTML Canvas (culled)   PostgreSQL + Realtime
    (imperative redraw)         (RLS + place_pixel RPC)
```

## Canvas engine

- `engine/viewport.ts` — converts between grid coordinates (canvas cells) and
  screen coordinates. Handles zoom (with zoom-to-cursor), pan, and soft
  clamping so the viewport never wanders completely off the world.
- `engine/renderer.ts` — imperative `CanvasRenderingContext2D` renderer. It
  walks only the viewport-visible cell range and draws only occupied cells.
  The grid is **never** turned into DOM elements, and React does not
  re-render when pixels change.
- `engine/grid.ts` — bounds checks and Manhattan-distance helpers.

Rendering is driven by a `requestAnimationFrame` loop reading a mutable pixel
map ref, so realtime pixel arrivals redraw the canvas without React
re-rendering the grid.

## Data flow: placing a pixel

1. User clicks/taps a cell (or the click is a drag — panning takes priority;
   a short tap triggers placement).
2. `usePlacement` validates coordinates and colour client-first
   (fast failure), guards duplicate in-flight requests, then calls
   `worldService.placePixel(x, y, color)`.
3. The service calls the PostgreSQL RPC `place_pixel` (SECURITY DEFINER),
   which inside one transaction:
   - validates the world, coordinates and colour,
   - enforces the per-user cooldown (read from `worlds.cooldown_seconds`,
     default 30s),
   - upserts the pixel (`on conflict` last-write-wins),
   - inserts a `pixel_events` row,
   - updates `user_stats`.
4. The RPC returns the placed pixel; the service returns it to the UI.
5. Concurrently, Supabase Realtime broadcasts the `pixels` INSERT to every
   subscribed session; each session's `usePixels` applies the pixel to its
   mutable map and the canvas loop redraws.
6. `useStats` refreshes the contributor total via the `user_stats`
   realtime channel.

The frontend **never** decides whether a placement is valid — every
acceptance decision happens inside the trusted RPC.

## Realtime system

- `postgres_changes` on `pixels` (INSERT, filtered by `world_id`) pushes new
  pixels to all sessions.
- `postgres_changes` on `pixel_events` (INSERT) pushes activity-feed items.
- `postgres_changes` on `user_stats` (UPDATE) pushes contributor totals.
- Connection status is exposed (`connected` / `connecting` /
  `disconnected`) and shown in the navbar.
- Duplicate event processing is prevented: a placement echo matching the
  just-placed pixel id is ignored.
- After reconnection the client re-syncs by re-fetching pixels from the
  database (the authoritative persisted state), so missed updates are
  recovered.

## Database

Migrations live in `supabase/migrations/`:

- `0001_initial_schema.sql` — `worlds`, `profiles`, `pixels`,
  `pixel_events`, `user_stats`; Row Level Security; seeded public world
  (`cooldown_seconds = 30`).
- `0002_world_snapshots.sql` — `world_snapshots` (JSONB cell map, not
  duplicated per placement).
- `0003_challenges.sql` — `challenges` table with seeded invitations.
- `0004_placement_rpc.sql` — `place_pixel` and `create_world_snapshot`
  SECURITY DEFINER functions.

Row Level Security: reads are public on all tables; writes are restricted.
Clients cannot insert into `pixels`, `pixel_events` or `user_stats` directly
— every write funnels through the RPCs.

## Identity

- Supabase Auth with anonymous sign-in for guests (persistent UUID identity)
  plus optional email/password registration/login.
- No authentication tokens or secrets are exposed to components; they live
  only in the Supabase client module (`src/lib/supabase.ts`).

## Local development mode

When `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are not configured, the
app persists pixels in `localStorage` and simulates cross-tab updates via the
`storage` event. A banner states this is development mode, not production
multiplayer.
