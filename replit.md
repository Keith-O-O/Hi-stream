# HiStream

A fully-featured Netflix-style Video-on-Demand web app with JWT auth, multiple user profiles, subscription tiers, a curated content catalog, a custom video player, watchlist, continue-watching progress tracking, and personalized recommendations.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/histream run dev` — run the React frontend (served from ROOT path `/`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — JWT signing secret

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 18 + Vite + Tailwind CSS + shadcn/ui + framer-motion + wouter
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Auth: JWT (jsonwebtoken + bcrypt), stored in localStorage
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle for server)

## Where things live

- `artifacts/histream/` — React frontend (all pages, components, contexts)
- `artifacts/api-server/src/routes/` — Express route handlers (auth, profiles, content, watchlist, progress, subscription)
- `lib/db/src/schema/` — Drizzle ORM schemas (users.ts, content.ts)
- `lib/api-client-react/src/generated/` — Auto-generated React Query hooks and Zod schemas
- `lib/api-spec/` — OpenAPI specification source of truth

## Architecture decisions

- **JWT in localStorage**: Token stored as `histream_token`, active profile as `histream_profile_id`. The `setAuthTokenGetter` from `@workspace/api-client-react` attaches it to all API calls as a Bearer token.
- **`cast` is a reserved PostgreSQL word**: All raw SQL must quote it as `"cast"`. Drizzle handles this automatically via schema definition.
- **OpenAPI-first contract**: All API types flow from `lib/api-spec/openapi.yaml` → Orval codegen → hooks & Zod schemas. Do not edit generated files manually.
- **Content tiers**: content has `required_tier` (free/basic/premium), subscription controls access.
- **Profile-scoped features**: Watchlist and progress are per-profile (profileId required in query params), not per-user.

## Product

- **Auth**: Register/login with email+password, JWT sessions
- **Profiles**: Up to 5 profiles per account (adult + kids), color-coded avatars
- **Home**: Featured hero content, trending row, continue-watching, watchlist, genre rows, recommendations
- **Browse**: Grid view with search, genre filter, type filter (movie/series)
- **Title Detail**: Full metadata, cast/director, resume/play, add to watchlist, similar titles
- **Video Player**: Custom controls, seek bar, volume, playback speed, fullscreen, skip intro, progress auto-save every 10s
- **Subscription**: Free/Basic/Premium tiers with feature comparison and live tier switching
- **Account**: Subscription management, profile management, catalog stats

## User preferences

- Dark cinematic theme: near-black background (#0a0a0a), crimson primary (`hsl(354 86% 45%)`)
- Netflix-style layout: horizontal scrolling content rows on home, grid on browse
- Edits code locally in VSCode on Windows, pushes to GitHub, uses Replit only for testing/fixing
- For Replit preview to work, use the `artifacts/histream: web` workflow (port 18628), NOT the `HiStream Frontend` workflow (port 3000)

## Gotchas

- `cast` is a reserved PostgreSQL word — always quote it in raw SQL: `"cast"`
- When Orval generates both path-param AND query-param variants, it can cause TS2308 collisions — solved by renaming operationIds
- `setAuthTokenGetter` is exported from `@workspace/api-client-react` (main index), NOT from the deep path `./src/custom-fetch` (not in package exports)
- `useGetWatchlist` and `useGetProgress` take `params` as the first argument directly (e.g. `{ profileId: 123 }`), not wrapped in `{ params: { ... } }`
- Run `pnpm --filter @workspace/db run push` after any schema change before starting the API server

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- OpenAPI spec: `lib/api-spec/openapi.yaml`
- DB schema: `lib/db/src/schema/`
