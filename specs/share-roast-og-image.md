# Shareable Roast OG Image

## Goal

Make completed roasts shareable through a public `/share/[slug]` route that has dynamic metadata and an automatically generated Open Graph image based on the selected Pencil OG frame, rendered with Takumi.

## Context reviewed

- `src/app/(app)/roast/[id]/page.tsx`
- `src/components/roast-result/page.tsx`
- `src/app/layout.tsx`
- `src/trpc/routers/roast-reports.ts`
- `docs/superpowers/specs/2026-03-24-share-roast-og-image-design.md`
- selected Pencil frame `Screen 4 - OG Image` (`4J5QT`) in `/Users/gabrielstedile/Downloads/devroast.pen`
- Takumi docs: migration from Next.js `ImageResponse`

## Decision

Keep the private roast route as-is for app usage, but introduce a separate public share route keyed by persisted `shareSlug`. Automatically ensure every completed roast has a share slug, serve public metadata from `/share/[slug]`, and render its OG image on demand with Takumi through an App Router `opengraph-image` route whose layout follows the selected Pencil frame closely.

## Scope

- In: automatic `shareSlug` creation for completed roasts, public `/share/[slug]` route, route-level dynamic metadata, Takumi-based `opengraph-image` rendering, a JSX OG card component matching the selected Pencil frame, and activating the private roast share CTA to point to the public share URL.
- Out: image pre-generation/storage, social analytics, editing/customizing the share card, background asset pipelines, and any redesign of the private roast result page beyond enabling the share link.

## Implementation outline

- Extend the roast persistence flow so every successfully completed roast has a stable `shareSlug` without waiting for a user click.
- Generate `shareSlug` as a URL-safe public token owned by the report lifecycle, enforce uniqueness at persistence time, retry on collision, and keep the slug immutable once assigned.
- For already-completed roasts that predate this feature, assign a missing `shareSlug` lazily the next time the private roast flow touches the persisted report, so old roasts become shareable without a dedicated backfill-only feature.
- Add a public data read path by `shareSlug` that returns only the share-safe roast fields needed for the share page, metadata, and OG card.
- Create `src/app/share/[slug]/page.tsx` as the public route and add `generateMetadata` there using persisted roast data for title, description, Open Graph, and Twitter fields.
- Create `src/app/share/[slug]/opengraph-image.tsx` (or the equivalent App Router image route) and render Takumi `ImageResponse` from a dedicated OG JSX component.
- Implement that OG JSX component to mirror the selected Pencil frame: dark background, small devroast branding row, oversized score, verdict row, compact language/line metadata, and centered quote.
- Activate the private roast `$ share_roast` CTA as a copy-link action: clicking it copies the public `/share/[slug]` URL to the clipboard and shows lightweight success feedback; if clipboard write is unavailable, the UI falls back to revealing/selecting the URL for manual copy.

## Public share contract

- The public route exposes only share-safe roast fields: `shareSlug`, `score`, `verdict`, `verdictQuote`, `languageLabel`, `lineCount`, and minimal descriptive text needed for the public page and OG image.
- The public route does not expose provider payloads, internal IDs, session IDs, or private operational metadata.
- `/share/[slug]` renders only for completed roasts with a valid `shareSlug`.
- Missing slug, invalid slug, or non-completed roast state returns `404`.
- The OG image route uses the same share-safe contract and also returns `404` for invalid/unavailable slugs.

## Acceptance criteria

- Every completed roast has a persisted `shareSlug` automatically.
- Visiting `/share/[slug]` loads a public roast page for valid completed roasts and returns `404` for missing/invalid slugs.
- The share route emits dynamic metadata with Open Graph and Twitter image references.
- The OG image is generated on demand with Takumi and visually matches the selected Pencil frame closely.
- The private roast page exposes a real share action that points to the public share URL.
- If OG rendering hits an unexpected data issue, the response still degrades to a safe minimal card instead of crashing.

## Risks / open questions

- The main risk is visual fidelity: the Pencil frame is simple but typography-heavy, so the Takumi implementation must handle font loading and spacing carefully to avoid a social card that feels off-brand.
