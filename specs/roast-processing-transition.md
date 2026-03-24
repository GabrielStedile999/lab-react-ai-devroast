# Roast Processing Transition

## Goal

Fix the roast status transition so the user can land on the processing screen, see `roasting in progress...`, and then automatically transition to the completed roast result without needing a manual page refresh.

## Context reviewed

- `src/components/home/hero-code-input.tsx`
- `src/app/(app)/roast/[id]/page.tsx`
- `src/components/roast-result/processing-state.tsx`
- `src/components/roast-result/page.tsx`
- `src/trpc/routers/roast-reports.ts`
- `docs/superpowers/specs/2026-03-24-roast-processing-transition-design.md`

## Decision

Keep the roast result route server-rendered and keep the current backend status flow (`processing` -> `completed`). Fix the transition at the processing-state client component by turning the current one-shot refresh into a continuous polling loop that re-arms itself while the processing screen stays mounted.

## Scope

- In: updating the processing-state client polling behavior, keeping the existing server route decision logic, and adding targeted tests for repeated refresh scheduling and cleanup.
- Out: moving roast status loading to React Query, redesigning the roast result page, changing roast report status semantics, or changing roast submission creation flow.

## Implementation outline

- Keep `src/app/(app)/roast/[id]/page.tsx` as the server boundary that reads `caller.roastReports.getByRouteId({ id })` and chooses between empty, processing, and completed states.
- Update `src/components/roast-result/processing-state.tsx` so it continues scheduling `router.refresh()` attempts while the component remains mounted in the processing state.
- Use the server-provided `pollAfterMs` as the refresh cadence instead of introducing a new hardcoded client interval.
- Add a guard so the client component does not stack overlapping refresh attempts.
- Stop polling automatically when the component unmounts, which happens naturally once the route re-renders into the completed roast page.

## Acceptance criteria

- After `router.push(`/roast/${routeId}`)` from the homepage, the processing page appears immediately if the roast is not yet completed.
- While the page remains in the processing state, it continues refreshing automatically until the server returns a completed roast.
- Once the server returns `completed`, the route transitions to the roast result page without manual refresh.
- Polling is cleaned up on unmount and does not continue after the processing screen is replaced.
- No backend contract or roast layout changes are introduced.

## Risks / open questions

- The main risk is creating overlapping refresh timers if the processing state schedules the next poll too eagerly, so the implementation should explicitly prevent concurrent in-flight refresh attempts.
