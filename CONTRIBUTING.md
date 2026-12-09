# Contributing to TinyWorld

Thanks for contributing! TinyWorld is a real-time collaborative pixel canvas.
Please keep contributions focused, tested, and documented.

## Getting started

1. Fork the repo and create a branch from `main`.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Create `.env` from `.env.example` (placeholders only — never commit real
   credentials).
4. Run the dev server:

   ```bash
   npm run dev
   ```

5. Run the test suite:

   ```bash
   npm test
   npm run typecheck
   ```

## Committing

We follow conventional commit prefixes (`feat:`, `fix:`, `docs:`, `refactor:`,
`test:`, `chore:`). Each commit should be a meaningful, independently useful
milestone — no empty or cosmetic-only commits.

Before pushing:

1. `git status --short` — review changed files.
2. Run the relevant tests (`npm test` or `npm run test:e2e`).
3. `git diff` — review the full diff.
4. Stage only files related to the milestone.
5. Commit with a descriptive message.
6. Push and verify the push succeeded.

Never force-push, rewrite history, delete remote branches, or commit `.env`
files/credentials.

## Testing

- Unit/integration tests: Vitest + React Testing Library (`src/tests/`).
- End-to-end: Playwright (`e2e/`).

Run the full suite before opening a pull request:

```bash
npm test
npm run test:e2e
npm run build
```

## Code style

- TypeScript strict mode; no unexplained `any`.
- Small, single-responsibility components and hooks.
- Canvas rendering is imperative (no DOM-per-cell); React does not re-render
  the grid on each pixel.
- All write validation happens server-side (Supabase RPC + RLS); never trust
  the client.

## Supabase

Schema migrations live in `supabase/migrations/`. Apply them to your project
before developing features that depend on the database:

```bash
supabase db push
# or run each .sql file in the Supabase SQL editor in order
```

## License

MIT
