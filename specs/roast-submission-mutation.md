# Roast Submission Mutation

## Goal

Let the homepage CTA create a real roast submission through tRPC and redirect the user to a persisted roast result page.

## Context reviewed

- `src/components/home/hero-code-input.tsx`
- `src/components/home/code-input-shell.tsx`
- `src/trpc/routers/roast-reports.ts`
- `src/db/schema/*`
- `src/db/seed.ts`

## Decision

Add a tRPC mutation that creates a submission plus a persisted pending report in Postgres. The roast page should then advance that report through a simple mock processing lifecycle and refresh until the completed result is ready.

## Scope

- In: homepage submit mutation, simple deterministic mock roast generation, pending/processing lifecycle, redirect to the new roast route, and inline submit error feedback.
- In: route-level loading for the remaining leaderboard page.
- Out: async background jobs, real LLM analysis, and streaming status polling.

## Implementation outline

- Add `roastReports.createMockRoast` to create submission plus a pending report.
- Reuse a small mock analysis mapper inside the tRPC layer and complete the report when the roast route is queried after a short delay.
- Update the homepage CTA to call the mutation and navigate to the returned route id.
- Render a processing state on the roast page and refresh while the report is not ready.
- Add a `loading.tsx` for `/leaderboard` to cover the remaining async page-level fetch.
