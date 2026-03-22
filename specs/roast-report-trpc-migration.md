# Roast Report tRPC Migration

## Goal

Move the roast result page to tRPC with a UI-ready contract and real empty/loading states.

## Context reviewed

- `src/app/roast/[id]/page.tsx`
- `src/components/roast-result/page.tsx`
- `src/components/roast-result/data.ts`
- `src/db/queries/roast-reports.ts`

## Decision

Add a dedicated tRPC router for roast report reads. The procedure should return a UI-ready roast result model so the route stays thin and the component remains presentational.

## Scope

- In: tRPC roast report read procedure, mapping from DB result to page model, and route migration.
- In: loading and empty-state handling when a roast result does not exist yet.
- Out: roast submission mutations and result generation workflow.

## Implementation outline

- Add a `roastReports` tRPC router with a read procedure by route id.
- Extract/define a shared roast result view model type.
- Map DB entities to the page contract inside the tRPC layer.
- Update `src/app/roast/[id]/page.tsx` to use the tRPC caller and render an explicit empty state when no result exists.
