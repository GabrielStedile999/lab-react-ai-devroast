# Leaderboard tRPC Migration

## Goal

Move the `/leaderboard` page off direct DB access and reuse the same leaderboard presentation patterns already used on the homepage.

## Context reviewed

- `src/app/leaderboard/page.tsx`
- `src/components/home/leaderboard-preview.tsx`
- `src/components/home/home-leaderboard-preview.tsx`
- `src/trpc/routers/home.ts`

## Decision

Create a dedicated tRPC router for leaderboard page data and extract the shared leaderboard table/summary UI into reusable domain components consumed by both home and full page.

## Scope

- In: leaderboard page tRPC query, shared leaderboard section component, removal of duplicated preview markup, and extraction of fallback leaderboard data from the home-specific data file.
- Out: mutation flows and redesign of the leaderboard page.

## Implementation outline

- Add a `leaderboard` tRPC router with a page query.
- Extract reusable leaderboard section primitives into `src/components/leaderboard`.
- Move shared leaderboard fallback data/types out of `src/components/home/home-data.ts`.
- Update the homepage preview to use the shared component.
- Update `/leaderboard` to use tRPC instead of direct DB queries.
