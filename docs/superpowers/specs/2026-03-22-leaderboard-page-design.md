# Leaderboard Page Design

## Goal

Make `/leaderboard` follow the same App Router + tRPC data flow already used on the homepage, while preserving the current leaderboard experience: 20 worst public snippets, collapsible code rows, syntax highlight, and no pagination.

## Context reviewed

- This design doc intentionally lives under `docs/superpowers/specs/` to follow the brainstorming workflow used for this session; the repo's implementation-spec convention in `specs/*.md` still applies for follow-up execution artifacts.
- `src/app/leaderboard/page.tsx`
- `src/app/page.tsx`
- `src/components/home/home-page.tsx`
- `src/components/home/home-leaderboard-preview.tsx`
- `src/components/leaderboard/leaderboard-section.tsx`
- `src/components/leaderboard/leaderboard-code-row.tsx`
- `src/trpc/routers/leaderboard.ts`
- `src/trpc/routers/home.ts`
- `src/trpc/server.tsx`
- `src/db/queries/leaderboard.ts`
- `specs/home-leaderboard-code-expand.md`
- `specs/leaderboard-trpc-migration.md`

## Decision

Keep `leaderboard.getPageData` as the single backend source for the full leaderboard payload and migrate the page to the same server-prefetch + hydration + suspense pattern used on the homepage. The page route stays a thin Next wrapper, while a domain page component outside `src/app` owns the tRPC prefetch, hydration, loading state, and client-side data consumption.

## Scope

- In: `/leaderboard` server prefetch with `HydrateClient`, a dedicated leaderboard page content component using `useSuspenseQuery`, a page skeleton/loading state, guard rails for empty data, and reuse of the existing collapsible syntax-highlighted leaderboard rows.
- Out: ranking rule changes, pagination, filtering, custom error UX, database model changes, and redesign of the leaderboard visual structure.

## Implementation outline

- Keep `src/app/leaderboard/page.tsx` thin: metadata plus a single domain page component render, with no direct data fetching or layout orchestration beyond Next route concerns.
- Add a leaderboard page domain server component outside `src/app` to own `prefetch(trpc.leaderboard.getPageData.queryOptions())`, `HydrateClient`, the `Suspense` boundary, and a dedicated skeleton matching the current terminal-like layout.
- Add a small client renderer that reads `trpc.leaderboard.getPageData` via `useSuspenseQuery` and renders the spotlight snippet plus `LeaderboardSection` with `expandableCode` and `full`.
- Preserve the current backend contract in `src/trpc/routers/leaderboard.ts`: 20 lowest public scores, no pagination, same `rows/stats/isFallback` payload shape prepared for the UI.
- Handle the edge case where `rows` is empty so the page still renders safely if neither database nor fallback rows are available.

## Risks / open questions

- The current shared leaderboard components already cover the desired expandable code behavior, so the main risk is only over-coupling the new page flow to homepage-specific patterns; keep the new client renderer focused on full-page needs.
