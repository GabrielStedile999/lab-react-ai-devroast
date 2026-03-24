# Leaderboard Cache Components Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make homepage leaderboard data, homepage metrics data, and `/leaderboard` server data refresh at most once per hour using Next.js Cache Components, without page-level `revalidate` constants.

**Architecture:** Enable Cache Components in Next config and move caching to the server boundaries that actually call the tRPC server caller. Keep `/leaderboard` server-rendered with syntax highlighting intact, keep the homepage leaderboard preview server-rendered, and split homepage metrics into a cached server wrapper plus a tiny client presenter that preserves `NumberFlow` animation.

**Tech Stack:** Next.js App Router, React 19, Next Cache Components (`"use cache"`, `cacheLife`), tRPC v11, TypeScript, Tailwind CSS, Biome, Node test runner via `tsx`

---

## File Structure

- Modify: `next.config.ts` - enable Cache Components in Next config
- Modify: `src/app/leaderboard/page.tsx` - remove `force-dynamic` and keep route thin
- Modify: `src/app/leaderboard/page.test.ts` - update route contract test away from dynamic forcing
- Modify: `src/components/leaderboard/leaderboard-page-content.tsx` - add `"use cache"` and one-hour cache lifetime around server leaderboard data read
- Modify: `src/components/home/home-leaderboard-preview.tsx` - add `"use cache"` and one-hour cache lifetime around homepage leaderboard preview data read
- Modify: `src/components/home/home-page.tsx` - remove leaderboard-metrics-related `prefetch` and no-longer-needed hydration wiring for metrics data
- Modify: `src/components/home/home-metrics.tsx` - convert to a pure client presenter that receives metrics as props instead of querying tRPC directly
- Create: `src/components/home/home-metrics-server.tsx` - cached server wrapper that reads `caller.home.getMetrics()` once per hour and renders the client presenter
- Modify: `src/components/home/index.ts` - export the new server wrapper if needed by the page composition
- Optional create/modify regression tests near changed files if needed to lock cache directives and route wiring

## Task 1: Enable Cache Components and Remove Route-Level Dynamic Forcing

**Files:**
- Modify: `next.config.ts`
- Modify: `src/app/leaderboard/page.tsx`
- Modify: `src/app/leaderboard/page.test.ts`

- [ ] **Step 1: Write the failing route/config regression test**

Update `src/app/leaderboard/page.test.ts` so it no longer expects `force-dynamic` and instead asserts the route does not export that flag anymore. Add a companion source-level assertion for `next.config.ts` so the config requirement is locked in too.

```ts
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("leaderboard route no longer forces dynamic rendering", async () => {
  const file = new URL("./page.tsx", import.meta.url);
  const source = await readFile(file, "utf8");

  assert.doesNotMatch(source, /force-dynamic/);
});

test("next config enables cache components", async () => {
  const file = new URL("../../../next.config.ts", import.meta.url);
  const source = await readFile(file, "utf8");

  assert.match(source, /cacheComponents:\s*true/);
});
```

- [ ] **Step 2: Run the focused test to verify it fails**

Run: `node --import tsx --test src/app/leaderboard/page.test.ts`
Expected: FAIL because `src/app/leaderboard/page.tsx` still exports `force-dynamic`

- [ ] **Step 3: Implement the minimal config and route changes**

Update `next.config.ts` to enable Cache Components and remove `force-dynamic` from `src/app/leaderboard/page.tsx` while keeping the route thin.

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
};

export default nextConfig;
```

```tsx
import type { Metadata } from "next";

import { LeaderboardPage } from "@/components/leaderboard";

export const metadata: Metadata = {
  title: "Leaderboard | devroast",
  description:
    "Leaderboard for devroast backed by roast reports when available.",
};

export default function Leaderboard() {
  return <LeaderboardPage />;
}
```

- [ ] **Step 4: Run the focused test to verify it passes**

Run: `node --import tsx --test src/app/leaderboard/page.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add next.config.ts src/app/leaderboard/page.tsx src/app/leaderboard/page.test.ts
git commit -m "chore: enable cache components for leaderboard routes"
```

## Task 2: Cache the Full Leaderboard Page Data at the Server Boundary

**Files:**
- Modify: `src/components/leaderboard/leaderboard-page-content.tsx`
- Test: `src/components/leaderboard/leaderboard-page-content.server.test.ts`

- [ ] **Step 1: Write the failing cache-boundary test**

Add or update a source-level regression test that asserts the leaderboard page content file includes `"use cache"` and a one-hour cache lifetime declaration.

```ts
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("leaderboard page content uses cache components with one-hour lifetime", async () => {
  const file = new URL("./leaderboard-page-content.tsx", import.meta.url);
  const source = await readFile(file, "utf8");

  assert.match(source, /"use cache"/);
  assert.match(source, /cacheLife/);
  assert.match(source, /3600|"hours"/);
});
```

- [ ] **Step 2: Run the focused test to verify it fails**

Run: `node --import tsx --test src/components/leaderboard/leaderboard-page-content.server.test.ts`
Expected: FAIL because the file is not cached yet

- [ ] **Step 3: Implement the cached server boundary**

Update `src/components/leaderboard/leaderboard-page-content.tsx` to use Cache Components directly in the server component that calls `caller.leaderboard.getPageData()`.

Representative shape:

```tsx
import { cacheLife } from "next/cache";

import { CodeBlock, TerminalHeader } from "@/components/ui";
import { resolveCodeLanguage } from "@/lib/code-language";
import { caller } from "@/trpc/server";

import { getHighlightedSnippet } from "./get-highlighted-snippet";
import { LeaderboardSection } from "./leaderboard-section";

export async function LeaderboardPageContent() {
  "use cache";
  cacheLife({ revalidate: 3600 });

  const data = await caller.leaderboard.getPageData();
  // keep the existing empty state and full server-rendered UI unchanged
}
```

Keep the current spotlight snippet, syntax highlight, empty-state guard, and `LeaderboardSection` usage intact.

- [ ] **Step 4: Run the focused test to verify it passes**

Run: `node --import tsx --test src/components/leaderboard/leaderboard-page-content.server.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/components/leaderboard/leaderboard-page-content.tsx src/components/leaderboard/leaderboard-page-content.server.test.ts
git commit -m "feat: cache leaderboard page data for one hour"
```

## Task 3: Cache the Homepage Leaderboard Preview

**Files:**
- Modify: `src/components/home/home-leaderboard-preview.tsx`
- Optional test: `src/components/home/home-leaderboard-preview.test.ts`

- [ ] **Step 1: Write the failing preview cache test**

Add a source-level regression test that asserts `src/components/home/home-leaderboard-preview.tsx` includes `"use cache"` and a one-hour cache lifetime declaration.

```ts
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("home leaderboard preview uses one-hour cache components", async () => {
  const file = new URL("./home-leaderboard-preview.tsx", import.meta.url);
  const source = await readFile(file, "utf8");

  assert.match(source, /"use cache"/);
  assert.match(source, /cacheLife/);
  assert.match(source, /3600|"hours"/);
});
```

- [ ] **Step 2: Run the focused test to verify it fails**

Run: `node --import tsx --test src/components/home/home-leaderboard-preview.test.ts`
Expected: FAIL because preview caching is not implemented yet

- [ ] **Step 3: Implement the cached preview**

Update `src/components/home/home-leaderboard-preview.tsx` to import `cacheLife` from `next/cache`, add `"use cache"`, declare a one-hour cache lifetime, and keep the existing `caller.home.getLeaderboardPreview()` read plus `LeaderboardSection` rendering unchanged.

- [ ] **Step 4: Run the focused test to verify it passes**

Run: `node --import tsx --test src/components/home/home-leaderboard-preview.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/components/home/home-leaderboard-preview.tsx src/components/home/home-leaderboard-preview.test.ts
git commit -m "feat: cache home leaderboard preview for one hour"
```

## Task 4: Move Homepage Metrics Data to a Cached Server Wrapper

**Files:**
- Create: `src/components/home/home-metrics-server.tsx`
- Modify: `src/components/home/home-metrics.tsx`
- Modify: `src/components/home/home-page.tsx`
- Modify: `src/components/home/index.ts`
- Optional test: `src/components/home/home-metrics-server.test.ts`

- [ ] **Step 1: Write the failing metrics boundary test**

Add a source-level test that asserts the new server wrapper exists, uses `"use cache"`, and that `src/components/home/home-metrics.tsx` no longer imports `useSuspenseQuery` or `useTRPC`.

```ts
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("home metrics moves data fetching to cached server wrapper", async () => {
  const serverFile = new URL("./home-metrics-server.tsx", import.meta.url);
  const serverSource = await readFile(serverFile, "utf8");

  assert.match(serverSource, /"use cache"/);
  assert.match(serverSource, /caller\.home\.getMetrics/);
  assert.match(serverSource, /3600|"hours"/);

  const clientFile = new URL("./home-metrics.tsx", import.meta.url);
  const clientSource = await readFile(clientFile, "utf8");

  assert.doesNotMatch(clientSource, /useSuspenseQuery/);
  assert.doesNotMatch(clientSource, /useTRPC/);

  const pageFile = new URL("./home-page.tsx", import.meta.url);
  const pageSource = await readFile(pageFile, "utf8");

  assert.doesNotMatch(pageSource, /HydrateClient/);
  assert.doesNotMatch(pageSource, /prefetch\(trpc\.home\.getMetrics/);
});
```

- [ ] **Step 2: Run the focused test to verify it fails**

Run: `node --import tsx --test src/components/home/home-metrics-server.test.ts`
Expected: FAIL because the server wrapper does not exist yet and the client file still queries tRPC

- [ ] **Step 3: Implement the cached server wrapper and pure client presenter**

Create `src/components/home/home-metrics-server.tsx` as the cached server boundary:

```tsx
import { cacheLife } from "next/cache";

import { caller } from "@/trpc/server";

import { HomeMetrics } from "./home-metrics";

export async function HomeMetricsServer() {
  "use cache";
  cacheLife({ revalidate: 3600 });

  const data = await caller.home.getMetrics();

  return (
    <HomeMetrics
      averageScore={data.averageScore}
      totalRoasts={data.totalRoasts}
    />
  );
}
```

Refactor `src/components/home/home-metrics.tsx` into a pure client presenter with explicit props:

```tsx
"use client";

import NumberFlow from "@number-flow/react";
import { useEffect, useState } from "react";

export interface HomeMetricsProps {
  averageScore: number;
  totalRoasts: number;
}

export function HomeMetrics({ averageScore, totalRoasts }: HomeMetricsProps) {
  // keep the existing NumberFlow animation logic, driven by props
}
```

Update `src/components/home/home-page.tsx` to remove `prefetch(trpc.home.getMetrics.queryOptions())`, remove `HydrateClient` if it is no longer needed after this change set, and render `<HomeMetricsServer />` inside the existing `Suspense` slot. Update `src/components/home/index.ts` exports accordingly.

- [ ] **Step 4: Run the focused test to verify it passes**

Run: `node --import tsx --test src/components/home/home-metrics-server.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/components/home/home-metrics-server.tsx src/components/home/home-metrics.tsx src/components/home/home-page.tsx src/components/home/index.ts src/components/home/home-metrics-server.test.ts
git commit -m "refactor: cache home metrics on the server"
```

## Task 5: Verify End-to-End Behavior and Cache-Oriented Contracts

**Files:**
- Modify only if verification reveals issues in:
  - `next.config.ts`
  - `src/app/leaderboard/page.tsx`
  - `src/components/leaderboard/leaderboard-page-content.tsx`
  - `src/components/home/home-leaderboard-preview.tsx`
  - `src/components/home/home-metrics-server.tsx`
  - `src/components/home/home-metrics.tsx`
  - `src/components/home/home-page.tsx`

- [ ] **Step 1: Run formatting**

Run: `npm run format`
Expected: files are formatted without errors

- [ ] **Step 2: Run static checks**

Run: `npm run check`
Expected: PASS

- [ ] **Step 3: Run the production build**

Run: `npm run build`
Expected: PASS with Cache Components enabled and without `force-dynamic` on `/leaderboard`

- [ ] **Step 4: Run focused regression tests**

Run: `node --import tsx --test src/app/leaderboard/page.test.ts src/components/leaderboard/leaderboard-page-content.server.test.ts src/components/home/home-leaderboard-preview.test.ts src/components/home/home-metrics-server.test.ts`
Expected: PASS

- [ ] **Step 5: Manually verify homepage and leaderboard**

Run: `npm run dev`

Manual verification checklist:

- Open `http://localhost:3000/`
- Confirm homepage metrics still animate with `NumberFlow`
- Confirm homepage leaderboard preview still renders and looks unchanged
- Open `http://localhost:3000/leaderboard`
- Confirm spotlight snippet, syntax highlighting, and collapsible rows still work
- Confirm no `force-dynamic` behavior is required for `/leaderboard` anymore
- Confirm the UI is unchanged aside from caching behavior

- [ ] **Step 6: Commit only if verification required code fixes**

```bash
git add next.config.ts src/app/leaderboard/page.tsx src/app/leaderboard/page.test.ts src/components/leaderboard/leaderboard-page-content.tsx src/components/leaderboard/leaderboard-page-content.server.test.ts src/components/home/home-leaderboard-preview.tsx src/components/home/home-leaderboard-preview.test.ts src/components/home/home-metrics-server.tsx src/components/home/home-metrics.tsx src/components/home/home-page.tsx src/components/home/home-metrics-server.test.ts src/components/home/index.ts
git commit -m "fix: finalize leaderboard cache component rollout"
```

If no code changes were needed after verification, do not create an empty commit.

## Notes for the Implementer

- Keep cache declarations at the server boundaries that call the tRPC server caller; do not introduce page-level `export const revalidate`.
- Preserve the current leaderboard page as a server-rendered syntax-highlighted view; do not reintroduce client fetching there.
- Keep homepage client code only where interactivity exists (`NumberFlow` animation).
- If Next's Cache Components API requires a slightly different `cacheLife` signature in this project version, adapt the exact call while keeping the one-hour intent and the `"use cache"` boundary in the same file.
