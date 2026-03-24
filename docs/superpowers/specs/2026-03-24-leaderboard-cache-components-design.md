# Leaderboard Cache Components Design

## Goal

Make the homepage leaderboard data and the full `/leaderboard` page refresh at most once per hour by using Next.js Cache Components with `"use cache"`, while preserving the current UI and avoiding page-level `revalidate` constants.

## Context reviewed

- This design doc intentionally lives under `docs/superpowers/specs/` to follow the brainstorming workflow used for this session, and it will be mirrored in `specs/leaderboard-cache-components.md` so the repo keeps a canonical execution spec in `specs/*.md`.
- `src/app/leaderboard/page.tsx`
- `src/components/leaderboard/leaderboard-page.tsx`
- `src/components/leaderboard/leaderboard-page-content.tsx`
- `src/components/home/home-page.tsx`
- `src/components/home/home-leaderboard-preview.tsx`
- `src/components/home/home-metrics.tsx`
- `src/trpc/server.tsx`

## Decision

Enable Next.js Cache Components and move leaderboard-related caching to the server components that actually read the data. The full leaderboard page remains server-rendered, the homepage preview remains server-rendered, and homepage metrics shift to a server data boundary that passes cached values into a small client component used only for number animation.

Use the Cache Components pattern directly in each server boundary with `"use cache"` plus a one-hour cache lifetime declaration in the same component or server helper that calls the tRPC server caller.

## Scope

- In: enabling Cache Components in Next config, removing page-level dynamic forcing for `/leaderboard`, applying `"use cache"` plus a one-hour cache policy to the server boundaries that fetch homepage leaderboard data, homepage metrics data, and leaderboard page data, and trimming any now-unnecessary hydration/prefetch for those specific leaderboard-related reads.
- Out: on-demand invalidation, changes to ranking/query semantics, broader caching changes for roast pages or other routes, and redesign of the homepage or leaderboard UI.

## Implementation outline

- Enable Cache Components in the Next.js config so `"use cache"` boundaries are available.
- Mirror this approved design into `specs/leaderboard-cache-components.md` so implementation follows the repo's canonical spec location.
- Update the leaderboard page route to stop forcing full dynamic rendering and let a cached server component control refresh cadence.
- Apply `"use cache"` with a one-hour cache lifetime in `src/components/leaderboard/leaderboard-page-content.tsx` while keeping its existing server-rendered syntax-highlight flow.
- Apply the same cache pattern and one-hour lifetime in `src/components/home/home-leaderboard-preview.tsx`.
- Replace the homepage metrics data read with a cached server wrapper that fetches `caller.home.getMetrics()` once per hour and passes plain props to a small client child that keeps the existing `NumberFlow` animation.
- Remove the leaderboard-related prefetch/hydration path from `src/components/home/home-page.tsx` for `trpc.home.getMetrics.queryOptions()` and stop depending on `useSuspenseQuery` in the metrics data boundary, while keeping any unrelated hydration still required elsewhere.

## Acceptance criteria

- Homepage leaderboard preview keeps its current UI and reads cached data that refreshes no more than once per hour.
- Homepage metrics keep the current animated number presentation, but the data fetch moves to a server cache boundary that refreshes no more than once per hour.
- `/leaderboard` keeps the current spotlight snippet, collapsible rows, and syntax highlight while refreshing its server data no more than once per hour.
- No page-level `export const revalidate` is introduced for these routes.
- No `force-dynamic` remains on `/leaderboard` once the component-level cache is in place.

## Risks / open questions

- The homepage metrics currently depend on a client query for data plus animation, so the main implementation risk is preserving the current animated UX while moving the actual data fetch back to a cached server boundary.
