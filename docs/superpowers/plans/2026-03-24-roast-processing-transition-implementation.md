# Roast Processing Transition Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the roast status page continue polling automatically so a newly submitted roast transitions from `roasting in progress...` to the completed result without a manual refresh.

**Architecture:** Keep `src/app/(app)/roast/[id]/page.tsx` as the server-rendered route that chooses between empty, processing, and completed states. Fix the behavior in `src/components/roast-result/processing-state.tsx` by replacing the one-shot timer with a guarded polling loop that keeps calling `router.refresh()` while the processing component remains mounted, then stops naturally when the route re-renders to the completed page.

**Tech Stack:** Next.js App Router, React 19 client effects, Next navigation router refresh, TypeScript, Node test runner via `tsx`, Biome

---

## File Structure

- Create: `src/components/roast-result/processing-polling.ts` - small client-safe scheduler helper for repeated guarded polling
- Modify: `src/components/roast-result/processing-state.tsx` - replace one-shot refresh scheduling with a continuous guarded polling loop
- Create: `src/components/roast-result/processing-state.test.ts` - focused regression test for repeat scheduling and cleanup behavior
- Optional modify only if implementation truly needs it: `src/components/roast-result/index.ts` - export test-adjacent helpers only if a clean seam is required (prefer not to touch)

## Task 1: Lock the Processing Polling Contract with a Failing Test

**Files:**
- Create: `src/components/roast-result/processing-polling.ts`
- Create: `src/components/roast-result/processing-state.test.ts`

- [ ] **Step 1: Write the failing test**

Create a small scheduler helper in `src/components/roast-result/processing-polling.ts` and write a direct Node test for it in `src/components/roast-result/processing-state.test.ts`. Do not make a source-regex test the primary test seam.

Representative helper shape:

```ts
export interface ProcessingPollerOptions {
  onPoll: () => void;
  pollAfterMs: number;
}

export function createProcessingPoller({ onPoll, pollAfterMs }: ProcessingPollerOptions) {
  // scheduler implementation goes here later
}
```

Representative failing tests:

```ts
import assert from "node:assert/strict";
import test from "node:test";

import { createProcessingPoller } from "./processing-polling";

test("processing poller keeps scheduling while active", async () => {
  // fake timers + callback counter
  // expect more than one poll callback across successive timer flushes
});

test("processing poller stops scheduling after stop is called", async () => {
  // start, stop, flush timers
  // expect no further callbacks
});

test("processing poller does not overlap in-flight polls", async () => {
  // keep callback unresolved during one tick
  // expect no concurrent second callback before the first settles
});
```

- [ ] **Step 2: Run the focused test to verify it fails**

Run: `node --import tsx --test src/components/roast-result/processing-state.test.ts`
Expected: FAIL because the scheduler helper is not implemented yet or does not satisfy repeat scheduling / cleanup / no-overlap behavior.

- [ ] **Step 3: Commit the failing test only if your workflow/tooling requires a checkpoint**

Do not commit a permanently failing state to `main`. If using an isolated worktree branch, keep the failing test local and proceed directly to implementation.

## Task 2: Implement Continuous Guarded Polling

**Files:**
- Modify: `src/components/roast-result/processing-polling.ts`
- Modify: `src/components/roast-result/processing-state.tsx`
- Modify: `src/components/roast-result/processing-state.test.ts`

- [ ] **Step 1: Implement the minimal polling fix**

Implement the scheduler helper first, then wire it into `src/components/roast-result/processing-state.tsx` so the effect keeps polling while mounted.

Implementation requirements:

- Keep using `pollAfterMs` from props.
- Prevent overlapping refresh attempts.
- Keep cleanup on unmount.
- Do not change the rendered UI copy/layout.

Representative helper shape:

```ts
export function createProcessingPoller({ onPoll, pollAfterMs }: ProcessingPollerOptions) {
  let cancelled = false;
  let inFlight = false;
  let timer: ReturnType<typeof window.setTimeout> | undefined;

  async function run() {
    if (cancelled || inFlight) {
      return;
    }

    inFlight = true;

    try {
      await onPoll();
    } finally {
      inFlight = false;

      if (!cancelled) {
        schedule();
      }
    }
  }

  function schedule() {
    timer = window.setTimeout(() => {
      void run();
    }, pollAfterMs);
  }

  return {
    start() {
      schedule();
    },
    stop() {
      cancelled = true;
      if (timer) {
        window.clearTimeout(timer);
      }
    },
  };
}
```

Then wire it into the component with an awaited poll callback:

```tsx
useEffect(() => {
  const poller = createProcessingPoller({
    onPoll: async () => {
      router.refresh();
      await Promise.resolve();
    },
    pollAfterMs,
  });

  poller.start();

  return () => {
    poller.stop();
  };
}, [pollAfterMs, router]);
```

Refine the exact callback if a more reliable no-overlap boundary is needed, but preserve the design intent: one scheduled attempt at a time, automatically re-armed until unmount.

- [ ] **Step 2: Strengthen the test to verify the fixed behavior**

Update `src/components/roast-result/processing-state.test.ts` so it now checks all critical expectations:

- repeated scheduling exists (not just one-shot timeout)
- cleanup clears outstanding timer state
- overlapping refresh attempts are guarded

If you extracted a helper, test that helper directly. If not, use a stable source-level contract that checks for the loop/scheduler and the concurrency guard without overfitting to exact statement order.

- [ ] **Step 3: Run the focused test to verify it passes**

Run: `node --import tsx --test src/components/roast-result/processing-state.test.ts`
Expected: PASS

- [ ] **Step 4: Run formatting**

Run: `npm run format`
Expected: files are formatted without errors

- [ ] **Step 5: Run static checks**

Run: `npm run check`
Expected: PASS

- [ ] **Step 6: Run the production build**

Run: `npm run build`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add src/components/roast-result/processing-polling.ts src/components/roast-result/processing-state.tsx src/components/roast-result/processing-state.test.ts
git commit -m "fix: continue polling roast processing state"
```

## Task 3: Verify the End-to-End Roast Transition

**Files:**
- Modify only if verification reveals issues in:
  - `src/components/roast-result/processing-polling.ts`
  - `src/components/roast-result/processing-state.tsx`
  - `src/components/roast-result/processing-state.test.ts`

- [ ] **Step 1: Verify local prerequisites for manual flow**

Run: `npm run db:up`
Expected: local Postgres container is available if this flow depends on the current DB-backed roast path in your environment

Then verify the rest of the local app prerequisites:

- confirm `.env` exists with a valid `DATABASE_URL`
- run `npm run db:migrate`
- run `npm run db:seed` if your local environment needs seeded data for the roast flow to be reproducible

If your local environment already has these prerequisites ready, note that and proceed without re-running setup.

- [ ] **Step 2: Run formatting**

Run: `npm run format`
Expected: files are formatted without errors

- [ ] **Step 3: Run static checks again**

Run: `npm run check`
Expected: PASS

- [ ] **Step 4: Run the production build**

Run: `npm run build`
Expected: PASS

- [ ] **Step 5: Run the focused regression test again**

Run: `node --import tsx --test src/components/roast-result/processing-state.test.ts`
Expected: PASS

- [ ] **Step 6: Manually verify the roast transition**

Run: `npm run dev`

Manual verification checklist:

- Open `http://localhost:3000/`
- Submit code with `$ roast_my_code`
- Confirm navigation lands on `/roast/<id>` processing state immediately
- Confirm `roasting in progress...` appears first
- Wait without manually refreshing
- Confirm the page transitions to the completed roast result automatically
- Confirm no obvious refresh loop remains once the completed page is shown

- [ ] **Step 7: Add a follow-up fix only if manual verification finds one**

If manual verification reveals another issue inside this scope, implement the smallest possible fix, re-run the focused test plus `npm run check` / `npm run build`, and commit it:

```bash
git add src/components/roast-result/processing-polling.ts src/components/roast-result/processing-state.tsx src/components/roast-result/processing-state.test.ts
git commit -m "fix: stabilize roast processing transition"
```

If no extra code changes were needed, do not create an empty commit.

## Notes for the Implementer

- Keep the route architecture as-is: `src/app/(app)/roast/[id]/page.tsx` should remain the server decision boundary.
- Do not move this flow to React Query or tRPC client polling.
- Do not change `pollAfterMs` semantics in the router unless you discover a separate root cause that blocks the client fix; if that happens, stop and surface it instead of broadening scope silently.
- Favor a small helper or internal scheduler if it makes repeated polling easier to reason about and test.
