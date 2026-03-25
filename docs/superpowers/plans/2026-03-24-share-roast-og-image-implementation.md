# Shareable Roast OG Image Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a public `/share/[slug]` route for completed roasts with dynamic metadata, a Takumi-rendered Open Graph image based on the selected Pencil frame, and an active share-link CTA on the private roast page.

**Architecture:** Keep the private `/roast/[id]` route for app usage, but ensure completed reports automatically get a stable `shareSlug` in persistence. Add a public share route that reads only share-safe roast fields, generate metadata from persisted data, and render the OG image with a dedicated Takumi image route + JSX card component that mirrors the Pencil design. The private roast page’s share CTA becomes a copy-link interaction that targets the public share URL.

**Tech Stack:** Next.js App Router, dynamic metadata, Takumi `@takumi-rs/image-response`, tRPC, Drizzle ORM, TypeScript, Node test runner via `tsx`, Tailwind CSS, Pencil design reference

**Assumptions:** Metadata uses absolute URLs derived from a required public site origin env var (documented in `.env.example`, e.g. `NEXT_PUBLIC_APP_URL`), and route-level tests use a lightweight unit-style harness that invokes pure route helpers / route modules directly rather than a full browser/App Router integration runner.

---

## File Structure

- Modify: `package.json` - add Takumi runtime dependency
- Modify: `next.config.ts` - add any Takumi compatibility config required by the chosen version (for example `serverExternalPackages` if needed)
- Modify: `.env.example` - document public site origin/base URL for metadata image URLs if required
- Modify: `src/features/roast/server/persistence.ts` - generate and persist immutable `shareSlug` for completed roasts, including lazy assignment for older completed reports without a slug
- Modify: `src/features/roast/server/persistence.test.ts` - cover slug generation, immutability, collision retry, and lazy backfill behavior
- Modify: `src/trpc/routers/roast-reports.ts` - expose a share-safe lookup by slug if not already present in a lower layer, and pass `shareSlug` through the private completed route payload if needed for the share CTA
- Modify: `src/trpc/types.ts` - add typed share-route payloads if useful for UI/public route consumption
- Create: `src/features/roast/share/share-contract.ts` - share-safe data mapping for page + metadata + OG image
- Create: `src/features/roast/share/share-contract.test.ts` - direct tests for share-safe mapping and 404 gating
- Create: `src/components/roast-share/og-card.tsx` - Takumi/JSX OG card component matching the selected Pencil frame
- Create: `src/components/roast-share/public-page.tsx` - public share page composition using share-safe data
- Create: `src/app/share/[slug]/page.tsx` - public route rendering and `notFound()` handling
- Create: `src/app/share/[slug]/opengraph-image.tsx` - Takumi image route
- Create: `src/app/share/[slug]/page.test.ts` - route-level contract tests for valid/invalid slug behavior and metadata shaping
- Modify: `src/components/roast-result/page.tsx` - replace the disabled share CTA with a copy-link interaction targeting `/share/[slug]`
- Modify: `src/components/roast-result/page.test.ts` - assert the share CTA is active and no longer disabled

## Task 1: Persist Stable Share Slugs for Completed Roasts

**Files:**
- Modify: `src/features/roast/server/persistence.ts`
- Modify: `src/features/roast/server/persistence.test.ts`

- [ ] **Step 1: Write the failing persistence tests**

Extend `src/features/roast/server/persistence.test.ts` with direct behavior tests for share slug lifecycle:

- completed reports receive a `shareSlug`
- an existing slug is preserved (immutability)
- slug generation retries on collision
- already-completed older reports without a slug get one lazily when read through the private flow

Representative tests:

```ts
test("completed roast gets a share slug exactly once", async () => {
  const persistence = createRoastPersistence({ makeShareSlug: createDeterministicSlugFactory(["share-1"]) });
  const { routeId } = await persistence.createPendingReport(input);
  const claim = await persistence.claimPendingGeneration(routeId);

  await persistence.completeReport({ ...args, reportId: claim.report.id, roast });

  const snapshot = await persistence.getReportByRouteId(routeId);

  assert.equal(snapshot?.report.shareSlug, "share-1");
});

test("existing share slug is preserved on subsequent reads", async () => {
  // complete once with share-1, read again, assert it stays share-1
});
```

- [ ] **Step 2: Run the focused test to verify it fails**

Run: `node --import tsx --test src/features/roast/server/persistence.test.ts`
Expected: FAIL because completed reports do not automatically gain stable immutable slugs yet.

- [ ] **Step 3: Implement the minimal persistence changes**

Update `src/features/roast/server/persistence.ts` to own slug creation. Add a `makeShareSlug` generator option if that makes tests deterministic.

Representative additions:

```ts
interface RoastPersistenceOptions {
  database?: ReturnType<typeof invariantDb>;
  makePublicId?: () => string;
  makeShareSlug?: () => string;
  now?: () => Date;
}

function defaultMakeShareSlug() {
  return randomUUID().replace(/-/g, "").slice(0, 12);
}
```

On completion:

- if `shareSlug` is already set, preserve it
- else generate one, retry on uniqueness collision, and persist it atomically with the completed report update

For older completed reports lacking `shareSlug`, assign one lazily during `getReportByRouteId()` or a small helper invoked from it, but only for completed reports.

- [ ] **Step 4: Run the focused test to verify it passes**

Run: `node --import tsx --test src/features/roast/server/persistence.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/features/roast/server/persistence.ts src/features/roast/server/persistence.test.ts
git commit -m "feat: persist stable roast share slugs"
```

## Task 2: Define the Share-Safe Data Contract and Public Lookup Flow

**Files:**
- Create: `src/features/roast/share/share-contract.ts`
- Create: `src/features/roast/share/share-contract.test.ts`
- Modify: `src/trpc/routers/roast-reports.ts`
- Modify: `src/trpc/types.ts`

- [ ] **Step 1: Write the failing share-contract tests**

Create `src/features/roast/share/share-contract.test.ts` to assert:

- completed reports map to a share-safe payload
- internal/provider/session data is not exposed
- invalid/missing/non-completed states resolve to `null`/not-found

Representative test:

```ts
import assert from "node:assert/strict";
import test from "node:test";

import { mapShareableRoast } from "./share-contract";

test("share contract keeps only public roast fields", async () => {
  const shared = mapShareableRoast(snapshot);

  assert.deepEqual(shared, {
    languageLabel: "typescript",
    lineCount: 4,
    score: 7.2,
    shareSlug: "share-1",
    verdict: "solid",
    verdictQuote: '"quote"',
  });
});

test("non-completed roast is not shareable", async () => {
  assert.equal(mapShareableRoast(processingSnapshot), null);
});
```

- [ ] **Step 2: Run the focused test to verify it fails**

Run: `node --import tsx --test src/features/roast/share/share-contract.test.ts`
Expected: FAIL because the share-safe contract module does not exist yet.

- [ ] **Step 3: Implement the minimal share-safe mapping and lookup**

Create `src/features/roast/share/share-contract.ts` with a mapper that accepts the persisted roast snapshot/details and returns only share-safe fields. Then wire a public lookup into `src/trpc/routers/roast-reports.ts` or a lower-layer helper so the share route can query by `shareSlug`.

Representative shape:

```ts
export interface ShareableRoast {
  languageLabel: string;
  lineCount: number;
  shareDescription: string;
  score: number;
  shareSlug: string;
  verdict: string;
  verdictQuote: string;
}

export function mapShareableRoast(snapshot: RoastReportSnapshot | null): ShareableRoast | null {
  if (!snapshot || snapshot.report.status !== "completed" || !snapshot.report.shareSlug) {
    return null;
  }

  return {
    languageLabel: snapshot.submission.language,
    lineCount: snapshot.submission.lineCount,
    shareDescription: snapshot.report.summary ?? snapshot.report.shortHeadline ?? "Paste your code. Get roasted.",
    score: Number(snapshot.report.score),
    shareSlug: snapshot.report.shareSlug,
    verdict: snapshot.report.verdict ?? "rough",
    verdictQuote: formatVerdictQuote(snapshot.report.shortHeadline, snapshot.report.summary),
  };
}
```

Expose a typed read for the share route, for example `roastReports.getShareBySlug`, or a dedicated domain helper invoked by the route itself.

- [ ] **Step 4: Run the focused test to verify it passes**

Run: `node --import tsx --test src/features/roast/share/share-contract.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/features/roast/share/share-contract.ts src/features/roast/share/share-contract.test.ts src/trpc/routers/roast-reports.ts src/trpc/types.ts
git commit -m "feat: add share-safe roast contract"
```

## Task 3: Implement the Public Share Route and Dynamic Metadata

**Files:**
- Create: `src/components/roast-share/public-page.tsx`
- Create: `src/app/share/[slug]/page.tsx`
- Create: `src/app/share/[slug]/page.test.ts`
- Modify: `.env.example`
- Modify: `src/app/layout.tsx` to define `metadataBase` from a documented public origin env var if it is not already present

- [ ] **Step 1: Write the failing route/metadata tests**

Create `src/app/share/[slug]/page.test.ts` as a unit-style route module test with explicit mocks/helpers (not a full browser integration test) to assert:

- missing or invalid slug resolves to `notFound`
- a valid shareable roast renders the public page component
- `generateMetadata` includes Open Graph and Twitter fields pointing to the share image URL

Representative test direction:

```ts
test("share page metadata points to the opengraph image route", async () => {
  const metadata = await generateMetadataForTest("share-1", shareableRoast);

  assert.equal(metadata.openGraph?.images?.[0]?.url, "https://example.com/share/share-1/opengraph-image");
  assert.equal(metadata.twitter?.card, "summary_large_image");
});
```

Use one of these concrete seams in the test instead of pretending to do full App Router rendering:

- export a tiny share-page loader/helper from the route module and test it directly
- mock `next/navigation`'s `notFound`
- call `generateMetadata` directly with a mocked `caller.roastReports.getShareBySlug`

- [ ] **Step 2: Run the focused test to verify it fails**

Run: `node --import tsx --test src/app/share/[slug]/page.test.ts`
Expected: FAIL because the public route and metadata do not exist yet.

- [ ] **Step 3: Implement the minimal public route and metadata**

Create `src/app/share/[slug]/page.tsx` as a thin route with `generateMetadata`, using the share-safe lookup. Add a small `src/components/roast-share/public-page.tsx` for visual composition so `src/app` stays thin.

Representative route shape:

```tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { RoastSharePublicPage } from "@/components/roast-share/public-page";
import { caller } from "@/trpc/server";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const roast = await caller.roastReports.getShareBySlug({ slug });

  if (!roast) {
    return {};
  }

  const imagePath = `/share/${slug}/opengraph-image`;

  return {
    title: `${roast.score.toFixed(1)}/10 · ${roast.verdict} · devroast`,
    description: roast.verdictQuote,
    openGraph: {
      images: [{ url: imagePath, width: 1200, height: 630 }],
      title: `devroast · ${roast.score.toFixed(1)}/10`,
    },
    twitter: {
      card: "summary_large_image",
      images: [imagePath],
    },
  };
}

export default async function SharePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const roast = await caller.roastReports.getShareBySlug({ slug });

  if (!roast) {
    notFound();
  }

  return <RoastSharePublicPage roast={roast} />;
}
```

If absolute URLs are required, document and use `NEXT_PUBLIC_APP_URL` (or a chosen canonical env var) in `.env.example`.

Make this mandatory, not optional:

```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

and in `src/app/layout.tsx`:

```ts
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  title: "devroast",
  description: "Paste your code. Get roasted.",
};
```

- [ ] **Step 4: Run the focused test to verify it passes**

Run: `node --import tsx --test src/app/share/[slug]/page.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add .env.example src/components/roast-share/public-page.tsx src/app/share/[slug]/page.tsx src/app/share/[slug]/page.test.ts src/app/layout.tsx
git commit -m "feat: add public roast share route"
```

## Task 4: Render the OG Image with Takumi from the Pencil Design

**Files:**
- Modify: `package.json`
- Modify: `package-lock.json`
- Modify: `next.config.ts`
- Create: `src/components/roast-share/og-card.tsx`
- Create: `src/app/share/[slug]/opengraph-image.tsx`
- Create: `src/app/share/[slug]/opengraph-image.test.ts`

- [ ] **Step 1: Write the failing OG route/component tests**

Create `src/app/share/[slug]/opengraph-image.test.ts` to assert:

- the route resolves `404` for missing/non-shareable slugs
- the OG card receives the selected share-safe data
- the route uses Takumi `ImageResponse` instead of `next/og`
- the OG layout includes the key Pencil-frame content regions (branding, score, verdict, metadata, quote)
- malformed/unexpected share data degrades to a safe minimal OG card instead of crashing the response

Representative source/behavior check:

```ts
test("opengraph image route uses Takumi ImageResponse", async () => {
  const source = await readFile(file, "utf8");

  assert.match(source, /@takumi-rs\/image-response/);
  assert.doesNotMatch(source, /from ["']next\/og["']/);
});
```

- [ ] **Step 2: Run the focused test to verify it fails**

Run: `node --import tsx --test src/app/share/[slug]/opengraph-image.test.ts`
Expected: FAIL because the OG route/component does not exist yet.

- [ ] **Step 3: Install Takumi**

Run: `npm install @takumi-rs/image-response`
Expected: dependency is added to `package.json` and `package-lock.json`

- [ ] **Step 4: Implement the Takumi image route and OG card**

Apply any Next config changes needed by the chosen Takumi version.

Representative dependency/config changes:

```json
{
  "dependencies": {
    "@takumi-rs/image-response": "^0.73.1"
  }
}
```

If needed in `next.config.ts`:

```ts
const nextConfig: NextConfig = {
  cacheComponents: true,
  serverExternalPackages: ["@takumi-rs/core"],
};
```

Create `src/components/roast-share/og-card.tsx` to follow the selected Pencil frame (`4J5QT`).

Representative card shape:

```tsx
export function RoastShareOgCard({ roast }: { roast: ShareableRoast }) {
  return (
    <div style={{ background: "#0A0A0A", color: "#FAFAFA", width: "100%", height: "100%", display: "flex", border: "1px solid #2A2A2A" }}>
      <div style={{ display: "flex", flexDirection: "column", width: "100%", justifyContent: "center", alignItems: "center", gap: 28, padding: 64 }}>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ color: "#10B981", fontSize: 24 }}>{">"}</span>
          <span style={{ fontSize: 20 }}>devroast</span>
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 4 }}>
          <span style={{ color: "#F59E0B", fontSize: 160, fontWeight: 900 }}>{roast.score.toFixed(1)}</span>
          <span style={{ color: "#4B5563", fontSize: 56 }}>/10</span>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <div style={{ width: 12, height: 12, borderRadius: 999, background: "#EF4444" }} />
          <span style={{ color: "#EF4444", fontSize: 20 }}>{roast.verdict}</span>
        </div>
        <span style={{ color: "#4B5563", fontSize: 16 }}>{`lang: ${roast.languageLabel} · ${roast.lineCount} lines`}</span>
        <p style={{ color: "#FAFAFA", fontSize: 22, textAlign: "center", maxWidth: "100%" }}>{roast.verdictQuote}</p>
      </div>
    </div>
  );
}
```

Then create `src/app/share/[slug]/opengraph-image.tsx` with Takumi:

```tsx
import { ImageResponse } from "@takumi-rs/image-response";
import { notFound } from "next/navigation";

import { RoastShareOgCard } from "@/components/roast-share/og-card";
import { caller } from "@/trpc/server";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const roast = await caller.roastReports.getShareBySlug({ slug });

  if (!roast) {
    notFound();
  }

  return new ImageResponse(<RoastShareOgCard roast={roast} />, size);
}
```

If font fidelity needs explicit loading, load the same mono fonts used by the app into Takumi here instead of relying on defaults.

Also implement a safe fallback card path for unexpected malformed share data. Example direction:

```tsx
function SafeFallbackOgCard({ slug }: { slug: string }) {
  return (
    <div style={{ background: "#0A0A0A", color: "#FAFAFA", width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 16 }}>
      <span style={{ color: "#10B981", fontSize: 24 }}>{"> devroast"}</span>
      <span style={{ color: "#FAFAFA", fontSize: 42 }}>shared roast</span>
      <span style={{ color: "#4B5563", fontSize: 18 }}>{slug}</span>
    </div>
  );
}
```

The route should still `404` for missing/non-shareable slugs, but if valid share data is present and a rendering/mapping edge case occurs, it should respond with the safe fallback card instead of throwing.

- [ ] **Step 5: Run the focused test to verify it passes**

Run: `node --import tsx --test src/app/share/[slug]/opengraph-image.test.ts`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json next.config.ts src/components/roast-share/og-card.tsx src/app/share/[slug]/opengraph-image.tsx src/app/share/[slug]/opengraph-image.test.ts
git commit -m "feat: render roast share og image with takumi"
```

## Task 5: Activate the Private Share CTA and Verify the End-to-End Share Flow

**Files:**
- Modify: `src/components/roast-result/page.tsx`
- Modify: `src/components/roast-result/page.test.ts`
- Modify only if verification reveals issues in any share-route or OG files above

- [ ] **Step 1: Write the failing share CTA test**

Update `src/components/roast-result/page.test.ts` so it no longer expects a disabled placeholder. Instead assert the CTA is active and tied to the public share URL behavior.

Representative direction:

```ts
test("RoastResultPage exposes an active share action", async () => {
  const source = await readFile(roastResultPageFile, "utf8");

  assert.doesNotMatch(source, /aria-disabled=\{true\}/);
  assert.match(source, /navigator\.clipboard|copyShareUrl|shareSlug/);
});
```

- [ ] **Step 2: Run the focused test to verify it fails**

Run: `node --import tsx --test src/components/roast-result/page.test.ts`
Expected: FAIL because the share CTA is still disabled.

- [ ] **Step 3: Implement the active copy-link CTA**

Update `src/components/roast-result/page.tsx` so completed roasts with a `shareSlug` expose a copy action for `/share/[slug]`.

Preferred behavior:

- click copies the full public share URL to clipboard
- small inline success feedback appears briefly
- if clipboard is unavailable, reveal/select the URL for manual copy

If this requires a small client child for interactivity, extract one rather than converting the whole page to client rendering.

- [ ] **Step 4: Run focused tests and full verification**

Run:

- `node --import tsx --test src/components/roast-result/page.test.ts src/app/share/[slug]/page.test.ts src/app/share/[slug]/opengraph-image.test.ts src/features/roast/share/share-contract.test.ts src/features/roast/server/persistence.test.ts`
- `npm run format`
- `npm run check`
- `npm run build`

Expected: all pass

- [ ] **Step 5: Manually verify the share flow**

Run: `npm run dev`

Manual verification checklist:

- Open a completed roast private page
- Click `$ share_roast`
- Confirm the copied/fallback URL points to `/share/<slug>`
- Open `/share/<slug>` and confirm the public page renders for a completed roast
- Open browser devtools or inspect page source enough to confirm dynamic metadata is present for the share page
- Request `/share/<slug>/opengraph-image` and confirm it returns an image
- Verify the image visually against the selected Pencil frame: score emphasis, branding row, verdict, metadata, quote, dark background
- Confirm invalid slugs 404 for both page and image route

- [ ] **Step 6: Commit only if verification required follow-up fixes**

```bash
git add src/components/roast-result/page.tsx src/components/roast-result/page.test.ts src/features/roast/server/persistence.ts src/features/roast/server/persistence.test.ts src/features/roast/share/share-contract.ts src/features/roast/share/share-contract.test.ts src/components/roast-share/public-page.tsx src/components/roast-share/og-card.tsx src/app/share/[slug]/page.tsx src/app/share/[slug]/page.test.ts src/app/share/[slug]/opengraph-image.tsx src/app/share/[slug]/opengraph-image.test.ts package.json package-lock.json next.config.ts .env.example
git commit -m "fix: finalize roast share image flow"
```

If no code changes were needed after verification, do not create an empty commit.

## Notes for the Implementer

- Keep the public share route strictly share-safe; do not leak provider payloads or private/internal metadata.
- Keep `src/app` thin: page composition belongs in domain components where practical.
- If Takumi requires font loading for visual fidelity, load fonts in the image route/component and test the result visually against the Pencil screenshot.
- Avoid storage/CDN complexity in this first cut; on-demand rendering is the intended scope.
