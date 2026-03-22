# tRPC Implementation

## Goal

Add tRPC as the typed API/backend layer for `devroast`, integrated with Next.js App Router, React Query, and Server Components so the app can fetch data through a single shared contract on both server and client.

## Context reviewed

- `package.json`
- `src/app/layout.tsx`
- `src/app/page.tsx`
- `src/db/queries/leaderboard.ts`
- `src/db/queries/roast-reports.ts`
- https://trpc.io/docs/client/tanstack-react-query/setup
- https://trpc.io/docs/client/tanstack-react-query/server-components

## Decision

Use tRPC v11 with `@trpc/tanstack-react-query` as the default API layer. Follow the RSC pattern from the docs: a shared app router, `fetchRequestHandler` on `/api/trpc`, a request-scoped Query Client, a client-side `TRPCProvider`, and a server-side `trpc` options proxy plus caller for SSR and server components. Keep Drizzle access inside procedures instead of calling `src/db/queries` directly from pages/components.

## Scope

- In: base tRPC setup, app router, context, API route, React Query provider, server helpers, and first routers for leaderboard and roast reports.
- In: migration of current page data access to tRPC entrypoints.
- Out: auth, protected procedures, subscriptions, server actions replacement, and full roast creation workflow if the mutation contract is still undefined.

## Implementation outline

- Add deps: `@trpc/server`, `@trpc/client`, `@trpc/tanstack-react-query`, `@tanstack/react-query`, and `zod`.
- Create `src/trpc/init.ts` with cached context creation, router factory, and base procedure.
- Create `src/trpc/routers/_app.ts` plus domain routers like `leaderboard` and `roastReports`; export `AppRouter`.
- Create `src/app/api/trpc/[trpc]/route.ts` with `fetchRequestHandler`.
- Create `src/trpc/query-client.ts`, `src/trpc/client.tsx`, and `src/trpc/server.tsx` following the official RSC setup.
- Mount the tRPC/React Query provider in `src/app/layout.tsx`.
- For server-rendered pages, prefetch with `trpc.<route>.<procedure>.queryOptions(...)` and wrap UI with a hydration boundary/helper.
- For server-only reads inside RSCs, use the server caller; for client components, consume `useQuery`/`useMutation` through `useTRPC()`.
- Keep input/output validation in procedures with `zod`; return UI-ready shapes from routers, not raw page-specific transforms in components.

## Risks / open questions

- We should decide whether existing code in `src/db/queries` becomes internal router helpers or is fully moved under `src/trpc`.
- If we adopt `superjson` later for richer payloads, we must wire the transformer on both server and client query hydration paths.
