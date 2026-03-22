# Home Shame Leaderboard

## Goal

Show the homepage shame leaderboard with exactly 3 worst snippets, live footer metrics like total roasts, and a skeleton loading state while data loads.

## Context reviewed

- `src/components/home/leaderboard-preview.tsx`
- `src/components/home/home-page.tsx`
- `src/components/home/home-data.ts`
- `src/trpc/routers/home.ts`

## Decision

Use tRPC for the homepage leaderboard data through a dedicated home procedure that returns the top 3 rows plus lightweight stats. Keep the homepage on the App Router data pattern already adopted: server prefetch, hydration, and `Suspense` with a dedicated skeleton.

## Scope

- In: homepage leaderboard with 3 rows, footer metric(s), fallback data, and loading skeleton.
- Out: full leaderboard page migration, mutations, and broader leaderboard refactors.

## Implementation outline

- Add a home tRPC procedure for leaderboard preview data.
- Create a homepage-specific leaderboard component pair: server wrapper + client renderer.
- Use `Suspense` with a skeleton for the homepage section.
- Keep fallback rows/stats from `home-data` when database data is unavailable.

## Risks / open questions

- The full leaderboard page still uses the older direct DB path until it is migrated separately.
