# TinyWorld Build Log

Milestone log of genuine, independently useful engineering changes.
Each entry records the milestone, implemented features, tests executed,
commit hash, and push status.

| # | Milestone | Features implemented | Tests executed | Commit hash | Push status |
|---|-----------|----------------------|----------------|-------------|-------------|
| 01 | Initialize application architecture and tooling | package.json, tsconfig, vite, vitest, tailwind, postcss, .env.example, vercel.json, index.html, favicon, src/index.css | `npx tsc --noEmit` passes | e273b39 | pushed |
| 02 | Add core types and utility functions | src/lib/types.ts, src/lib/utils.ts | `npx tsc --noEmit` passes | adbb01e | pushed |
| 03 | Implement canvas rendering engine | engine/viewport.ts, engine/grid.ts, engine/renderer.ts | `npx tsc --noEmit` passes | df54075 | pushed |
| 04 | Add zoom and pan viewport hook | hooks/useViewport.ts | `npx tsc --noEmit` passes | e6a961c | pushed |
| 05 | Add Supabase client and local dev fallback | lib/supabase.ts, lib/devMode.ts | `npx tsc --noEmit` passes | 0fa05bb | pushed |
| 06 | Add database migrations part 1 | supabase/migrations/0001, 0002 (schema, snapshots, RLS) | SQL reviewed; not executed locally (no Supabase project) | 0330356 | pushed |
| 07 | Add database migrations part 2 | supabase/migrations/0003 (challenges), 0004 (place_pixel, create_world_snapshot RPCs) | SQL reviewed | 805d4f5 | pushed |
| 08 | Implement profile and guest identity | context/AuthContext.tsx | `npx tsc --noEmit` passes | befd27a | pushed |
| 09 | Add world service interface | services/worldService.ts | `npx tsc --noEmit` passes | 3b574c1 | pushed |
| 10 | Add Supabase-backed world service | services/supabaseWorldService.ts | `npx tsc --noEmit` passes | ec3c641 | pushed |
| 11 | Add world state and placement hooks | hooks/usePixels, usePlacement, useStats, useWorldService | `npx tsc --noEmit` passes | 820affc | pushed |
| 12 | Add leaderboard, challenges and history hooks | hooks/useLeaderboard, useChallenges, useHistory | `npx tsc --noEmit` passes | bb36667 | pushed |
| 13 | Add UI primitive components | ui/Button, Badge, Spinner, Toast, DevModeBanner | `npx tsc --noEmit` passes | 8c4cf05 | pushed |
| 14 | Implement interactive pixel canvas | components/canvas/WorldCanvas.tsx | `npx tsc --noEmit` passes | d4db450 | pushed |
| 15 | Add navigation and application shell | layout/Navbar, layout/AppShell | `npx tsc --noEmit` passes | 7267558 | pushed |
| 16 | Add world info panel and activity feed | world/WorldInfo, world/ActivityFeed | `npx tsc --noEmit` passes | 5d86eca | pushed |
| 17 | Add challenges, leaderboard and snapshot history panels | world/ChallengePanel, LeaderboardBoard, SnapshotTimeline | `npx tsc --noEmit` passes | 5b7e6e4 | pushed |
| 18 | Add color palette and toolbar | palette/ColorPalette, toolbar/Toolbar | `npx tsc --noEmit` passes | 831b1bf | pushed |
| 19 | Add application pages | pages/WorldPage, LeaderboardPage, HistoryPage, NotFoundPage | `npx tsc --noEmit` passes | 01b7c92 | pushed |
| 20 | Assemble application shell and routing | src/main.tsx, src/App.tsx | `npx tsc --noEmit` passes | 54a2a0d | pushed |
| 21 | Add unit and integration tests | tests/unit (utils, viewport, placement, snapshot), tests/integration (pixels service, mocked Supabase) | `npm test`: 29/29 pass | 43fbccf | pushed |
| 22 | Add Playwright end-to-end tests | e2e/world.spec.ts, playwright.config.ts | `npm run test:e2e` (requires dev server + Supabase for multiplayer assertions) | 25988bd | pushed |
| 23 | Add guest sign-in prompt | components/auth/AuthPrompt.tsx | `npx tsc --noEmit` passes | 458f17c | pushed |
| 24 | Add README.md | README.md | docs only | 4216e4c | pushed |
| 25 | Add architecture document and contributing guide | docs/architecture.md, CONTRIBUTING.md | docs only | 612b584 | pushed |
| 26 | Final build and test verification | `npm run build`, `npm test` | build OK; 29/29 unit+integration tests pass | (see below) | pushed |
| 27 | Finalize build log | docs/BUILD_LOG.md | docs only | (see below) | pending |

## Notes

- The two earliest commits (b4dd54f "probe: test push access" and its
  revert 1f21c1c) predate this build log and were push-access probes only.
- Genuine feature commits: 25 (e273b39 through 612b584), plus
  verification commits 26-27 below.
- All commits were pushed to origin/main without force-push or history
  rewriting.
