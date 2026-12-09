# TinyWorld

"One world. Thousands of pixels. Everyone leaves a mark."

TinyWorld is one enormous shared pixel canvas. Every visitor can contribute
to one evolving digital world by placing pixels. Every contribution becomes
part of a shared artwork that changes over time.

The experience feels like a collaborative pixel-art experiment, a social
multiplayer canvas, and a community-driven digital artwork — a living world
with a history. It is enjoyable even when someone visits for only 30 seconds.

![TinyWorld canvas](docs/screenshot-canvas.png)

## Features

- **Shared world canvas** — a 256 × 256 pixel grid that everyone paints
  together. Zoom, pan, click or tap to place pixels. Mouse, touch and
  keyboard controls supported.
- **Real-time multiplayer** — pixel placements appear in every open session
  instantly via Supabase Realtime, with graceful reconnection and missed
  update recovery.
- **Guest identity** — no account required. A persistent anonymous identity
  is created so your contributions are remembered. Optional email/password
  registration and login via Supabase Auth.
- **Color palette** — curated palette, custom colour picker, eraser, and
  selected-colour preview. Fully keyboard navigable.
- **Secure placement** — every placement is validated and cooldown-enforced
  server-side through a PostgreSQL RPC (`place_pixel`). The client can never
  bypass validation, rate limits, or Row Level Security.
- **Cooldown & abuse prevention** — one placement per user every 30 seconds
  (configurable), enforced server-side and in the database, with duplicate
  request protection and safe error responses.
- **Leaderboard** — real contributor rankings computed from persisted
  placement records. No simulated or invented data.
- **Activity feed** — real placements (who, where, what colour, when).
- **Contribution statistics** — your total pixels and last placement time.
- **World history** — dated snapshots of the canvas; explore earlier states
  and see how the world evolved.
- **Community challenges** — build-a-tree, smiley face, five-colour build
  and more. Invitations to build (no image-recognition claims).
- **Mobile-ready** — touch-friendly canvas and compact controls; no
  horizontal overflow.
- **Offline/dev mode** — when no Supabase credentials are configured the app
  runs in a clearly labelled local development mode (pixels in browser
  storage). It is never presented as production multiplayer.

## Technology stack

- Frontend: React 18, TypeScript, Vite, Tailwind CSS, Lucide icons, HTML
  Canvas API, React Router
- Backend/infrastructure: Supabase (PostgreSQL, Realtime, Auth, Row Level
  Security, migrations)
- Testing: Vitest, React Testing Library, Playwright (E2E)
- Deployment: Vercel + hosted Supabase

## Architecture

See [`docs/architecture.md`](docs/architecture.md) for the data flow and
realtime system design.

## Project structure

```
tinyworld/
├── index.html
├── favicon.svg
├── package.json
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
├── tailwind.config.js
├── postcss.config.js
├── vercel.json
├── .env.example
├── src/
│   ├── main.tsx               # React entry point
│   ├── App.tsx                # Routes + auth gate
│   ├── index.css              # Tailwind + design tokens
│   ├── lib/
│   │   ├── types.ts           # Domain types
│   │   ├── utils.ts           # Colour / coordinate / formatting helpers
│   │   ├── supabase.ts        # Supabase client + dev-mode flag
│   │   └── devMode.ts         # LocalStorage fallback (dev mode only)
│   ├── engine/
│   │   ├── viewport.ts        # Zoom/pan grid <-> screen transform
│   │   ├── renderer.ts        # Imperative canvas renderer (viewport culled)
│   │   └── grid.ts            # Bounds / neighbourhood helpers
│   ├── context/
│   │   └── AuthContext.tsx    # Guest + Supabase Auth identity
│   ├── services/
│   │   ├── worldService.ts    # Service interface
│   │   └── supabaseWorldService.ts  # Supabase implementation
│   ├── lib/devMode.ts         # LocalStorage simulation (dev mode)
│   ├── hooks/
│   │   ├── useViewport.ts
│   │   ├── usePixels.ts
│   │   ├── usePlacement.ts
│   │   ├── useStats.ts
│   │   ├── useLeaderboard.ts
│   │   ├── useChallenges.ts
│   │   ├── useHistory.ts
│   │   └── useWorldService.ts
│   ├── components/
│   │   ├── layout/            # AppShell, Navbar
│   │   ├── canvas/            # WorldCanvas
│   │   ├── palette/           # ColorPalette
│   │   ├── toolbar/           # Toolbar
│   │   ├── world/             # WorldInfo, ActivityFeed, ChallengePanel,
│   │   │                      # LeaderboardBoard, SnapshotTimeline
│   │   ├── pages/             # WorldPage, LeaderboardPage, HistoryPage,
│   │   │                      # NotFoundPage
│   │   ├── auth/              # AuthPrompt
│   │   └── ui/                # Button, Badge, Spinner, Toast, DevModeBanner
│   └── tests/
│       ├── setup.ts
│       ├── unit/              # utils, viewport, placement, snapshots
│       └── integration/       # pixels service (mocked Supabase)
├── supabase/migrations/       # SQL migrations (0001–0004)
├── e2e/                       # Playwright end-to-end tests
├── docs/
│   ├── architecture.md
│   ├── CONTRIBUTING.md
│   └── BUILD_LOG.md
└── dist/                      # Production build output (gitignored)
```

## Local installation

1. Clone the repository and install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file from `.env.example`:

   ```bash
   cp .env.example .env
   ```

   Fill in your Supabase project URL and anon key (see "Supabase setup"
   below). If you leave them unset, the app runs in clearly labelled local
   development mode — pixels persist in browser storage only; this is not
   production multiplayer.

3. Start the development server:

   ```bash
   npm run dev
   ```

   Open http://localhost:5173.

## Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_SUPABASE_URL` | Yes (for production multiplayer) | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Yes (for production multiplayer) | Your Supabase anon/public key |
| `VITE_WORLD_ID` | No | Public world id (seeded by migrations) |
| `VITE_APP_NAME` | No | Application name |
| `VITE_DEV_MODE` | No | Set `"true"` to force local development mode |

Never commit real credentials. `.env` is gitignored; `.env.example`
contains placeholders only.

## Supabase setup

1. Create a project at https://app.supabase.com.
2. Copy `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from the project
   settings into `.env`.
3. Run the database migrations against your project:

   ```bash
   # via the Supabase CLI (if installed)
   supabase db push

   # or paste each file in order into the Supabase SQL editor:
   cat supabase/migrations/0001_initial_schema.sql
   cat supabase/migrations/0002_world_snapshots.sql
   cat supabase/migrations/0003_challenges.sql
   cat supabase/migrations/0004_placement_rpc.sql
   ```

   The migrations create `worlds`, `profiles`, `pixels`, `pixel_events`,
   `user_stats`, `world_snapshots` and `challenges` tables, seed the default
   world and challenges, enable Row Level Security, and install the
   `place_pixel` and `create_world_snapshot` RPC functions.
4. In the Supabase dashboard, enable Realtime for the `pixels` and
   `pixel_events` tables (Realtime → Data API).
5. (Optional) Enable email/password or OAuth providers in Authentication →
   Providers for registered accounts.

## Development commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build locally |
| `npm run typecheck` | Run TypeScript type checking |
| `npm test` | Run the Vitest unit/integration suite |
| `npm run test:e2e` | Run Playwright end-to-end tests |

## Production build

```bash
npm run build
```

Outputs to `dist/`. The build includes `tsc --noEmit` type checking and
Vite minification.

## Vercel deployment

1. Push this repository to GitHub.
2. Import the project in Vercel (it detects Vite automatically).
3. Add the environment variables from `.env.example` (never commit real
   values).
4. Deploy. Vercel routes are configured in `vercel.json` (SPA fallback to
   `index.html`, so nested routes work after refresh).
5. Run the Supabase migrations against your production Supabase project
   (see "Supabase setup").

No credentials are committed to the repository.

## Security considerations

- **No client-trusted writes.** Pixel placement goes through the
  `place_pixel` PostgreSQL function (SECURITY DEFINER), which validates
  coordinates, colour, authentication and the server-side cooldown. RLS
  rejects direct client inserts into `pixels`, `pixel_events` and
  `user_stats`.
- **Cooldown enforced server-side.** The one-pixel-per-user-per-30-seconds
  rule is checked inside the transaction that places the pixel, so it holds
  under concurrent attempts.
- **Row Level Security** is enabled on all tables; reads are public, writes
  are restricted to the authenticated owner (profiles) or to the trusted RPCs.
- **No secrets in client code.** The Supabase anon key is public by design
  (required for client-side Realtime), but no service-role keys or secrets
  are ever exposed.
- **Development mode is labelled.** Without Supabase credentials the app
  simulates persistence in localStorage and shows a banner stating it is not
  production multiplayer.

## Known limitations

- In local development mode, persistence is per-browser and "realtime" is
  simulated between tabs via localStorage events — not real multiplayer.
- Challenges are invitations to build; there is no automated image
  recognition or completion verification.
- The default world is 256 × 256 cells; larger worlds require performance
  tuning of the canvas renderer.

## Future roadmap

- Moderation tools (reports, takedowns).
- User profiles with avatars and galleries.
- Persistent per-user palettes and favourites.
- Scheduled automatic snapshots.
- More community challenges and periodic events.

## License

MIT
