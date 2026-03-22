# Leaderboard Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make `/leaderboard` use the same App Router + tRPC prefetch/hydration flow as the homepage while keeping the full leaderboard UI, 20 public results, collapsible rows, and syntax highlight intact.

**Architecture:** Keep `src/app/leaderboard/page.tsx` as a thin Next route that renders a new domain-level leaderboard page component. That domain component performs server-side tRPC prefetch + hydration, wraps a small client renderer in `Suspense`, and reuses the existing shared leaderboard UI for spotlight and row rendering. The tRPC router remains the single backend contract for the page payload.

**Tech Stack:** Next.js App Router, React 19, tRPC v11, TanStack Query, TypeScript, Tailwind CSS, Biome

---

## File Structure

- Create: `src/components/leaderboard/leaderboard-page.tsx` - server domain wrapper that owns `prefetch`, `HydrateClient`, and `Suspense`
- Create: `src/components/leaderboard/leaderboard-page-content.tsx` - client renderer using `useSuspenseQuery(trpc.leaderboard.getPageData.queryOptions())`
- Create: `src/components/leaderboard/leaderboard-page-skeleton.tsx` - full-page loading skeleton for `/leaderboard`
- Modify: `src/app/leaderboard/page.tsx` - reduce route to metadata + domain component render only
- Modify: `src/app/leaderboard/loading.tsx` - route loading file delegates to the new shared leaderboard page skeleton
- Modify: `src/components/leaderboard/index.ts` - export new leaderboard page components
- Optional modify only if needed during implementation: `src/trpc/types.ts` - add derived output alias for the new client renderer if it improves prop typing without duplicating inference

## Task 1: Lock the Route Boundary

**Files:**
- Modify: `src/app/leaderboard/page.tsx`
- Create: `src/components/leaderboard/leaderboard-page.tsx`
- Create: `src/components/leaderboard/leaderboard-page-content.tsx`
- Create: `src/components/leaderboard/leaderboard-page-skeleton.tsx`
- Modify: `src/components/leaderboard/index.ts`

- [ ] **Step 1: Write the failing route-shape change**

Replace the body of `src/app/leaderboard/page.tsx` so it only renders a domain component and intentionally imports a component that does not exist yet:

```tsx
import type { Metadata } from "next";

import { LeaderboardPage } from "@/components/leaderboard";

export const metadata: Metadata = {
  title: "Leaderboard | devroast",
  description:
    "Leaderboard for devroast backed by roast reports when available.",
};

export default function Page() {
  return <LeaderboardPage />;
}
```

- [ ] **Step 2: Run check to verify it fails**

Run: `npm run check`
Expected: FAIL with an import/export error for `LeaderboardPage`

- [ ] **Step 3: Write the minimal compilable boundary**

Create `src/components/leaderboard/leaderboard-page.tsx` and add placeholder dependencies so the boundary compiles immediately.

`src/components/leaderboard/leaderboard-page.tsx`

```tsx
import { Suspense } from "react";

import { HydrateClient, prefetch, trpc } from "@/trpc/server";

import { LeaderboardPageContent } from "./leaderboard-page-content";
import { LeaderboardPageSkeleton } from "./leaderboard-page-skeleton";

export function LeaderboardPage() {
  prefetch(trpc.leaderboard.getPageData.queryOptions());

  return (
    <HydrateClient>
      <Suspense fallback={<LeaderboardPageSkeleton />}>
        <LeaderboardPageContent />
      </Suspense>
    </HydrateClient>
  );
}
```

`src/components/leaderboard/leaderboard-page-content.tsx`

```tsx
"use client";

export function LeaderboardPageContent() {
  return null;
}
```

`src/components/leaderboard/leaderboard-page-skeleton.tsx`

```tsx
export function LeaderboardPageSkeleton() {
  return null;
}
```

Add these exports in `src/components/leaderboard/index.ts`:

```ts
export { LeaderboardPage } from "./leaderboard-page";
export { LeaderboardPageSkeleton } from "./leaderboard-page-skeleton";
```

- [ ] **Step 4: Run check to verify the boundary passes**

Run: `npm run check`
Expected: PASS

- [ ] **Step 5: Commit the boundary setup**

```bash
git add src/app/leaderboard/page.tsx src/components/leaderboard/leaderboard-page.tsx src/components/leaderboard/leaderboard-page-content.tsx src/components/leaderboard/leaderboard-page-skeleton.tsx src/components/leaderboard/index.ts
git commit -m "refactor: move leaderboard page wiring into domain component"
```

## Task 2: Add a Dedicated Leaderboard Skeleton and Route Loading Hookup

**Files:**
- Modify: `src/components/leaderboard/leaderboard-page-skeleton.tsx`
- Modify: `src/app/leaderboard/loading.tsx`

- [ ] **Step 1: Wire the route loading file to the shared skeleton**

Replace `src/app/leaderboard/loading.tsx` with:

```tsx
import { LeaderboardPageSkeleton } from "@/components/leaderboard";

export default function LeaderboardLoading() {
  return <LeaderboardPageSkeleton />;
}
```

- [ ] **Step 2: Replace the placeholder skeleton with the real layout**

Update `src/components/leaderboard/leaderboard-page-skeleton.tsx`:

```tsx
export function LeaderboardPageSkeleton() {
  return (
    <main className="min-h-[calc(100vh-56px)] bg-[#0A0A0A] text-[#FAFAFA]">
      <div className="mx-auto flex w-full max-w-[960px] flex-col gap-12 px-4 py-16 sm:px-6">
        <div className="flex flex-col gap-3">
          <div className="h-10 w-96 max-w-full animate-pulse bg-[#121212]" />
          <div className="h-5 w-full max-w-2xl animate-pulse bg-[#101010]" />
        </div>

        <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_220px] lg:items-start">
          <div className="h-[320px] animate-pulse border border-[#2A2A2A] bg-[#050505]" />
          <div className="flex flex-col gap-3 border border-[#2A2A2A] bg-[#050505] px-5 py-6">
            <div className="h-3 w-24 animate-pulse bg-[#121212]" />
            <div className="h-7 w-28 animate-pulse bg-[#151515]" />
            <div className="h-12 w-full animate-pulse bg-[#111111]" />
            <div className="h-4 w-32 animate-pulse bg-[#0F0F0F]" />
          </div>
        </section>

        <div className="overflow-hidden border border-[#2A2A2A] bg-[#050505]">
          <div className="grid h-10 grid-cols-[50px_70px_minmax(0,1fr)_100px] items-center gap-6 border-b border-[#2A2A2A] bg-[#0F0F0F] px-5">
            <div className="h-3 w-4 animate-pulse bg-[#1A1A1A]" />
            <div className="h-3 w-10 animate-pulse bg-[#1A1A1A]" />
            <div className="h-3 w-16 animate-pulse bg-[#1A1A1A]" />
            <div className="ml-auto h-3 w-8 animate-pulse bg-[#1A1A1A]" />
          </div>
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              className="grid grid-cols-[50px_70px_minmax(0,1fr)_100px] gap-6 border-b border-[#2A2A2A] px-5 py-4"
              key={`leaderboard-skeleton-${index + 1}`}
            >
              <div className="h-4 w-4 animate-pulse bg-[#141414]" />
              <div className="h-4 w-10 animate-pulse bg-[#141414]" />
              <div className="h-10 w-full animate-pulse bg-[#101010]" />
              <div className="ml-auto h-4 w-10 animate-pulse bg-[#141414]" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
```

- [ ] **Step 3: Run check to verify the loading state passes**

Run: `npm run check`
Expected: PASS

- [ ] **Step 4: Commit the loading state**

```bash
git add src/app/leaderboard/loading.tsx src/components/leaderboard/leaderboard-page-skeleton.tsx
git commit -m "feat: add leaderboard page suspense skeleton"
```

## Task 3: Build the Suspense Renderer and Empty-State Guard

**Files:**
- Modify: `src/components/leaderboard/leaderboard-page-content.tsx`
- Optional modify: `src/trpc/types.ts`

- [ ] **Step 1: Write the failing client renderer**

Replace the placeholder in `src/components/leaderboard/leaderboard-page-content.tsx` with a deliberately incomplete implementation that references a missing helper:

```tsx
"use client";

import { useSuspenseQuery } from "@tanstack/react-query";

import { useTRPC } from "@/trpc/client";

export function LeaderboardPageContent() {
  const trpc = useTRPC();
  const { data } = useSuspenseQuery(trpc.leaderboard.getPageData.queryOptions());

  return data.rows.length > 0 ? null : <LeaderboardEmptyState />;
}
```

- [ ] **Step 2: Run check to verify it fails**

Run: `npm run check`
Expected: FAIL because `LeaderboardEmptyState` is undefined and the renderer is incomplete

- [ ] **Step 3: Replace it with the real hydrated renderer**

Update `src/components/leaderboard/leaderboard-page-content.tsx`:

```tsx
"use client";

import { useSuspenseQuery } from "@tanstack/react-query";

import { CodeBlock, TerminalHeader } from "@/components/ui";
import { resolveCodeLanguage } from "@/lib/code-language";
import { useTRPC } from "@/trpc/client";

import { LeaderboardSection } from "./leaderboard-section";

function EmptyLeaderboardState() {
  return (
    <main className="min-h-[calc(100vh-56px)] bg-[#0A0A0A] text-[#FAFAFA]">
      <div className="mx-auto flex w-full max-w-[960px] flex-col gap-6 px-4 py-16 sm:px-6">
        <h1 className="text-3xl font-bold [font-family:var(--font-jetbrains-mono)] sm:text-4xl">
          worst code. ranked publicly.
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-[#6B7280] [font-family:var(--font-ibm-plex-mono)]">
          No leaderboard entries are available yet.
        </p>
      </div>
    </main>
  );
}

export function LeaderboardPageContent() {
  const trpc = useTRPC();
  const { data } = useSuspenseQuery(trpc.leaderboard.getPageData.queryOptions());

  const highlightedSnippet = data.rows[0];

  if (!highlightedSnippet) {
    return <EmptyLeaderboardState />;
  }

  return (
    <main className="min-h-[calc(100vh-56px)] bg-[#0A0A0A] text-[#FAFAFA]">
      <div className="mx-auto flex w-full max-w-[960px] flex-col gap-12 px-4 py-16 sm:px-6">
        <div className="flex flex-col gap-3">
          <h1 className="text-3xl font-bold text-[#FAFAFA] [font-family:var(--font-jetbrains-mono)] sm:text-4xl">
            worst code. ranked publicly.
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-[#6B7280] [font-family:var(--font-ibm-plex-mono)]">
            Worst code, ranked publicly. When Postgres is seeded this page reads
            real roast reports; otherwise it falls back to the current mock set.
          </p>
        </div>

        <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_220px] lg:items-start">
          <div className="overflow-hidden border border-[#2A2A2A] bg-[#050505]">
            <TerminalHeader caption={`${highlightedSnippet.language}.txt`} />
            <CodeBlock
              code={highlightedSnippet.sourceCode}
              lang={resolveCodeLanguage(highlightedSnippet.language)}
            />
          </div>

          <div className="flex flex-col gap-3 border border-[#2A2A2A] bg-[#050505] px-5 py-6">
            <p className="text-xs text-[#4B5563] [font-family:var(--font-jetbrains-mono)]">
              spotlight snippet
            </p>
            <p className="text-lg text-[#FAFAFA] [font-family:var(--font-jetbrains-mono)]">
              rank #{highlightedSnippet.rank}
            </p>
            <p className="text-sm text-[#6B7280] [font-family:var(--font-ibm-plex-mono)]">
              Current lowest score on the board: {highlightedSnippet.score.toFixed(1)}/10.
            </p>
            <p className="text-xs text-[#4B5563] [font-family:var(--font-ibm-plex-mono)]">
              Average shame: {data.stats.averageScore.toFixed(1)}/10
            </p>
          </div>
        </section>

        <LeaderboardSection
          averageScore={data.stats.averageScore}
          expandableCode
          full
          isFallback={data.isFallback}
          rows={data.rows}
          totalRoasts={data.stats.totalRoasts}
        />
      </div>
    </main>
  );
}
```

If prop inference becomes noisy, add this alias to `src/trpc/types.ts`:

```ts
export type LeaderboardPageQueryData = RouterOutputs["leaderboard"]["getPageData"];
```

- [ ] **Step 4: Run check to verify it passes**

Run: `npm run check`
Expected: PASS

- [ ] **Step 5: Commit the hydrated renderer**

```bash
git add src/components/leaderboard/leaderboard-page-content.tsx
git add src/trpc/types.ts  # only if you actually added the optional alias
git commit -m "feat: hydrate leaderboard page data on the client"
```

## Task 4: Validate the Full Flow End-to-End

**Files:**
- Modify only if verification reveals issues in:
  - `src/components/leaderboard/leaderboard-page.tsx`
  - `src/components/leaderboard/leaderboard-page-content.tsx`
  - `src/components/leaderboard/leaderboard-page-skeleton.tsx`
  - `src/app/leaderboard/page.tsx`
  - `src/app/leaderboard/loading.tsx`

- [ ] **Step 1: Run formatting**

Run: `npm run format`
Expected: files are formatted without errors

- [ ] **Step 2: Run static checks**

Run: `npm run check`
Expected: PASS

- [ ] **Step 3: Run the production build**

Run: `npm run build`
Expected: PASS and `/leaderboard` compiles successfully

- [ ] **Step 4: Verify the runtime behavior manually**

Run: `npm run dev`

Manual verification checklist:

- Open `http://localhost:3000/leaderboard`
- Confirm the page renders the existing header, spotlight snippet, and 20-row leaderboard
- Confirm the highlighted spotlight snippet still uses syntax highlighting
- Expand and collapse at least one leaderboard row and confirm the code block opens correctly
- Confirm the loading state renders the dedicated skeleton during refresh/navigation
- If the database is not seeded, confirm fallback copy still appears; if seeded, confirm live leaderboard copy still appears

- [ ] **Step 5: Commit the verified integration**

```bash
git add src/app/leaderboard/page.tsx src/app/leaderboard/loading.tsx src/components/leaderboard/index.ts src/components/leaderboard/leaderboard-page.tsx src/components/leaderboard/leaderboard-page-content.tsx src/components/leaderboard/leaderboard-page-skeleton.tsx
git add src/trpc/types.ts  # only if you actually modified it
git commit -m "feat: hydrate leaderboard page with suspense"
```

## Notes for the Implementer

- Do not change the ranking query semantics in `src/trpc/routers/leaderboard.ts` or `src/db/queries/leaderboard.ts`; the backend requirement here is to keep tRPC as the single contract, not to redesign the data source.
- Keep `src/app/leaderboard/page.tsx` thin per `src/app/AGENTS.md`; all visual composition belongs in `src/components/leaderboard`.
- Prefer not to move shared code into `src/components/ui`; these are leaderboard-domain concerns.
- If `npm run format` touches unrelated files, review carefully and commit only the leaderboard-specific changes for this feature.
