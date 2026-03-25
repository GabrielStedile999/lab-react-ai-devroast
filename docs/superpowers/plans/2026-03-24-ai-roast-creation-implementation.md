# AI Roast Creation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the mock-only roast creation path with a real server-side AI roast pipeline that preserves the current roast result UI, supports roast mode tone, and falls back to deterministic mock generation when the provider is unavailable or unusable.

**Architecture:** Keep `roastReports` as the typed tRPC entrypoint, but move roast generation into a dedicated server domain layer. That layer will expose a small orchestration API that tries an OpenAI-backed provider first, normalizes the model output into the existing roast UI contract, persists the result, and falls back to the current deterministic mock generator when the provider is missing, errors, or returns invalid structured output. Reads remain request-driven through `getByRouteId`, but processing must be idempotent so concurrent route polls do not duplicate generation work.

**Tech Stack:** Next.js App Router, tRPC v11, Drizzle ORM, Postgres, TypeScript, Zod, native `fetch`, Node test runner via `tsx`, Biome

---

## File Structure

- Modify: `.env.example` - document required AI provider env vars
- Create: `src/features/roast/server/contracts.ts` - shared roast generation input/output schemas and domain types
- Create: `src/features/roast/server/mock-generator.ts` - extracted deterministic fallback roast generation from the current router
- Create: `src/features/roast/server/openai-provider.ts` - OpenAI-backed provider implementation using server-side `fetch`
- Create: `src/features/roast/server/normalizer.ts` - strict normalization from provider payload into the existing roast result contract
- Create: `src/features/roast/server/orchestrator.ts` - provider-first, fallback-second orchestration API
- Create: `src/features/roast/server/persistence.ts` - report lifecycle helpers for pending/processing/completed/failed transitions and idempotent processing lock/update flow
- Create: `src/features/roast/server/index.ts` - small public surface for the roast server layer
- Modify: `src/trpc/routers/roast-reports.ts` - slim router to call the new server layer and expose UI-ready status/result payloads
- Modify: `src/trpc/types.ts` - extend route-state typing for failed/error UI state if needed
- Create: `src/components/roast-result/error-state.tsx` - dedicated failure UI for reports that stop in a failed state
- Modify: `src/components/roast-result/index.ts` - export the new error state component
- Modify: `src/app/(app)/roast/[id]/page.tsx` - handle failed/error route state explicitly
- Modify: `src/components/home/hero-code-input.tsx` - switch to the final `createRoast` procedure name if changed and preserve inline submit error handling
- Create: `src/features/roast/server/normalizer.test.ts` - direct tests for strict normalization
- Create: `src/features/roast/server/orchestrator.test.ts` - provider success/fallback/failure tests
- Create: `src/trpc/routers/roast-reports.test.ts` - route-state contract tests for processing/completed/failed branches
- Optional modify: `src/db/schema/enums.ts` and related migration files only if implementation decides the persisted enum must move from `failed` to `error`; prefer keeping DB `failed` and mapping it to an `error` UI state to avoid unnecessary schema churn

## Task 1: Extract the Roast Domain Contracts and Mock Fallback

**Files:**
- Create: `src/features/roast/server/contracts.ts`
- Create: `src/features/roast/server/mock-generator.ts`
- Modify: `src/trpc/routers/roast-reports.ts`
- Test: `src/features/roast/server/mock-generator.test.ts`

- [ ] **Step 1: Write the failing fallback-contract test**

Create `src/features/roast/server/mock-generator.test.ts` to assert that the extracted fallback generator returns the same essential roast shape the router currently synthesizes: score, verdict, summary/headline text, improved code, issues, and diff lines.

Representative test:

```ts
import assert from "node:assert/strict";
import test from "node:test";

import { generateMockRoast } from "./mock-generator";

test("mock roast generator returns a complete roast payload", async () => {
  const roast = generateMockRoast({
    language: "typescript",
    mode: "full_roast",
    sourceCode: "var total = 0;\nconsole.log(total);",
  });

  assert.equal(typeof roast.score, "number");
  assert.equal(typeof roast.verdict, "string");
  assert.ok(roast.findings.length > 0);
  assert.ok(roast.diffLines.length > 0);
  assert.equal(typeof roast.improvedCode, "string");
});
```

- [ ] **Step 2: Run the focused test to verify it fails**

Run: `node --import tsx --test src/features/roast/server/mock-generator.test.ts`
Expected: FAIL because the extracted server module does not exist yet.

- [ ] **Step 3: Implement the minimal extracted mock layer**

Create `src/features/roast/server/contracts.ts` with the shared domain input/output shapes, then move the current deterministic generator logic out of `src/trpc/routers/roast-reports.ts` into `src/features/roast/server/mock-generator.ts`.

Representative contract file:

```ts
import { z } from "zod";

export const roastGenerationInputSchema = z.object({
  language: z.enum(["javascript", "typescript", "tsx", "jsx", "python", "java", "go", "rust", "sql", "json", "yaml", "bash", "html", "css", "diff", "plaintext"]),
  mode: z.enum(["honest", "full_roast"]),
  sourceCode: z.string().trim().min(1).max(5000),
});

export const roastFindingSchema = z.object({
  category: z.enum(["architecture", "maintainability", "performance", "praise", "readability", "style", "other"]),
  description: z.string(),
  severity: z.enum(["critical", "good", "warning"]),
  title: z.string(),
});

export const roastDiffLineSchema = z.object({
  content: z.string(),
  lineType: z.enum(["added", "context", "removed"]),
  newLineNumber: z.number().nullable(),
  oldLineNumber: z.number().nullable(),
});

export const roastGenerationOutputSchema = z.object({
  diffLines: z.array(roastDiffLineSchema),
  findings: z.array(roastFindingSchema),
  improvedCode: z.string(),
  providerPayload: z.unknown().optional(),
  score: z.number(),
  summary: z.string(),
  verdict: z.enum(["needs_serious_help", "rough", "salvageable", "solid", "surprisingly_clean"]),
  verdictQuote: z.string(),
});
```

Export `generateMockRoast(input)` from `mock-generator.ts` and update the router to import from there instead of owning the fallback implementation inline.

- [ ] **Step 4: Run the focused test to verify it passes**

Run: `node --import tsx --test src/features/roast/server/mock-generator.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/features/roast/server/contracts.ts src/features/roast/server/mock-generator.ts src/features/roast/server/mock-generator.test.ts src/trpc/routers/roast-reports.ts
git commit -m "refactor: extract roast fallback generation layer"
```

## Task 2: Add the OpenAI Provider and Strict Normalization Layer

**Files:**
- Create: `src/features/roast/server/openai-provider.ts`
- Create: `src/features/roast/server/normalizer.ts`
- Modify: `.env.example`
- Test: `src/features/roast/server/normalizer.test.ts`

- [ ] **Step 1: Write the failing normalizer tests**

Create `src/features/roast/server/normalizer.test.ts` to cover:

- valid structured provider payload maps into the existing roast contract
- missing/invalid provider fields are rejected
- roast mode prompt metadata does not bypass contract validation

Representative test:

```ts
import assert from "node:assert/strict";
import test from "node:test";

import { normalizeProviderRoast } from "./normalizer";

test("normalizer converts structured provider output into roast domain output", async () => {
  const roast = normalizeProviderRoast({
    payload: {
      issues: [{ category: "style", description: "Avoid var", severity: "critical", title: "legacy variable declarations" }],
      score: 2.8,
      suggestedFix: "const total = 0;",
      summary: "Needs cleanup.",
      verdict: "rough",
      verdictQuote: "\"this code fights the language.\"",
    },
    sourceCode: "var total = 0;",
  });

  assert.equal(roast.verdict, "rough");
  assert.ok(roast.findings.length > 0);
});

test("normalizer rejects invalid provider payloads", async () => {
  assert.throws(() =>
    normalizeProviderRoast({ payload: { score: "bad" }, sourceCode: "var x = 1;" }),
  );
});
```

- [ ] **Step 2: Run the focused test to verify it fails**

Run: `node --import tsx --test src/features/roast/server/normalizer.test.ts`
Expected: FAIL because the provider normalization layer does not exist yet.

- [ ] **Step 3: Implement the minimal provider + normalizer**

Create `src/features/roast/server/openai-provider.ts` using native `fetch` against the OpenAI Responses/Chat endpoint with env-driven credentials, and create `src/features/roast/server/normalizer.ts` that parses the provider output into `roastGenerationOutputSchema`.

Concrete env vars to document in `.env.example`:

```env
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4.1-mini
```

Representative provider interface:

```ts
import { roastGenerationInputSchema } from "./contracts";

export interface RoastProviderResult {
  payload: unknown;
  provider: "openai";
  model: string;
}

export async function generateOpenAIRoast(input: RoastGenerationInput) {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL ?? "gpt-4.1-mini";

  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured.");
  }

  const prompt = buildRoastPrompt(input);

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      response_format: { type: "json_object" },
      messages: prompt,
      temperature: input.mode === "full_roast" ? 0.9 : 0.4,
    }),
  });

  // parse assistant JSON payload and return metadata + raw payload
}
```

Representative normalizer shape:

```ts
import { z } from "zod";

import { roastGenerationOutputSchema } from "./contracts";

const providerPayloadSchema = z.object({
  issues: z.array(z.object({
    category: z.string(),
    description: z.string(),
    severity: z.enum(["critical", "warning", "good"]),
    title: z.string(),
  })),
  score: z.number().min(0).max(10),
  suggestedFix: z.string(),
  summary: z.string(),
  verdict: z.enum(["needs_serious_help", "rough", "salvageable", "solid", "surprisingly_clean"]),
  verdictQuote: z.string(),
});

interface NormalizeProviderRoastOptions {
  payload: unknown;
  sourceCode: string;
}

export function normalizeProviderRoast({ payload, sourceCode }: NormalizeProviderRoastOptions) {
  const parsed = providerPayloadSchema.parse(payload);

  return roastGenerationOutputSchema.parse({
    diffLines: buildDiffLinesFromSource(sourceCode, parsed.suggestedFix),
    findings: parsed.issues,
    improvedCode: parsed.suggestedFix,
    providerPayload: payload,
    score: Number(parsed.score.toFixed(1)),
    summary: parsed.summary,
    verdict: parsed.verdict,
    verdictQuote: parsed.verdictQuote,
  });
}
```

- [ ] **Step 4: Run the focused normalizer test to verify it passes**

Run: `node --import tsx --test src/features/roast/server/normalizer.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add .env.example src/features/roast/server/openai-provider.ts src/features/roast/server/normalizer.ts src/features/roast/server/normalizer.test.ts
git commit -m "feat: add ai roast provider and normalizer"
```

## Task 3: Add Orchestration and Idempotent Persistence for Pending/Processing/Failed Reports

**Files:**
- Create: `src/features/roast/server/orchestrator.ts`
- Create: `src/features/roast/server/persistence.ts`
- Create: `src/features/roast/server/index.ts`
- Modify: `src/trpc/routers/roast-reports.ts`
- Test: `src/features/roast/server/orchestrator.test.ts`
- Test: `src/features/roast/server/persistence.test.ts`

- [ ] **Step 1: Write the failing orchestrator tests**

Create `src/features/roast/server/orchestrator.test.ts` to cover:

- provider success path persists/returns OpenAI-backed roast output
- missing API key or provider failure falls back to `generateMockRoast`
- invalid provider payload falls back to mock
- if both provider and fallback fail, orchestration returns/persists a failed report state

Representative test skeleton:

```ts
import assert from "node:assert/strict";
import test from "node:test";

import { generateRoastWithFallback } from "./orchestrator";

test("orchestrator falls back to mock when provider is unavailable", async () => {
  const roast = await generateRoastWithFallback({
    generateMock: async () => ({ /* valid output */ }),
    generateProvider: async () => {
      throw new Error("missing provider");
    },
    input: { language: "typescript", mode: "honest", sourceCode: "var x = 1;" },
  });

  assert.equal(roast.provider, "mock");
});
```

Create `src/features/roast/server/persistence.test.ts` to cover the spec-critical idempotency/concurrency rule at the persistence layer:

- only one request can win the `pending -> processing` transition for a given report
- subsequent concurrent reads observe the already-transitioned row instead of starting duplicate generation

Representative test direction:

```ts
import assert from "node:assert/strict";
import test from "node:test";

import { claimPendingReportForProcessing } from "./persistence";

test("only one caller can claim a pending report for processing", async () => {
  // insert a pending report in test DB
  // call claimPendingReportForProcessing twice
  // assert first claim succeeds and second returns already-processing/already-claimed state
});
```

- [ ] **Step 2: Run the focused test to verify it fails**

Run: `node --import tsx --test src/features/roast/server/orchestrator.test.ts src/features/roast/server/persistence.test.ts`
Expected: FAIL because orchestration/persistence modules do not exist yet.

- [ ] **Step 3: Implement the minimal orchestration + persistence layer**

Create `src/features/roast/server/orchestrator.ts` that tries OpenAI first, then fallback mock, and returns a normalized persisted-ready roast payload with provider metadata. Create `src/features/roast/server/persistence.ts` to isolate the database lifecycle.

Key persistence rules:

- `createPendingRoastSubmission(input)` inserts submission + pending report and returns `routeId` / report ids.
- `getLatestReportRecordByRouteId(routeId)` stays as the read helper.
- `processPendingReport(routeId)` must be idempotent:
  - if report is already `completed` or `failed`, return existing persisted state
  - if report is `pending`, atomically mark it `processing`
  - if another request already moved it to `processing`, do not generate again
  - only the request that wins the transition does provider/fallback generation and persistence
- persist DB status as `failed` (existing enum), then map it to an `error` UI state in the route contract to avoid unnecessary schema migration now

Representative route-state extension in `roast-reports.ts`:

```ts
const roastRouteStateSchema = z.discriminatedUnion("status", [
  z.object({ roast: roastResultSchema, status: z.literal("completed") }),
  z.object({ pollAfterMs: z.number(), routeId: z.string(), status: z.literal("processing") }),
  z.object({ message: z.string(), routeId: z.string(), status: z.literal("error") }),
]);
```

Rename the mutation from `createMockRoast` to `createRoast` in `src/trpc/routers/roast-reports.ts`, but keep the returned shape `{ routeId }` unchanged for the UI.

- [ ] **Step 4: Run the focused orchestrator test to verify it passes**

Run: `node --import tsx --test src/features/roast/server/orchestrator.test.ts src/features/roast/server/persistence.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/features/roast/server/orchestrator.ts src/features/roast/server/persistence.ts src/features/roast/server/index.ts src/features/roast/server/orchestrator.test.ts src/features/roast/server/persistence.test.ts src/trpc/routers/roast-reports.ts
git commit -m "feat: orchestrate ai roast generation with fallback"
```

## Task 4: Update UI Wiring for the Final Mutation and Explicit Error State

**Files:**
- Modify: `src/components/home/hero-code-input.tsx`
- Modify: `src/components/home/hero-code-input.test.ts`
- Modify: `src/app/(app)/roast/[id]/page.tsx`
- Create: `src/components/roast-result/error-state.tsx`
- Modify: `src/components/roast-result/index.ts`
- Modify: `src/trpc/types.ts`
- Test: `src/trpc/routers/roast-reports.test.ts`

- [ ] **Step 1: Write the failing UI/route-state tests**

Create `src/trpc/routers/roast-reports.test.ts` as a contract test that asserts:

- the mutation exposed to the client is `createRoast`
- `getByRouteId` can return `processing`, `completed`, and `error`
- `error` includes a user-safe message and route id

Also add a small source-level check in `src/components/home/hero-code-input.test.ts` if needed to ensure the client mutation name has moved off `createMockRoast`.

Representative test:

```ts
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("hero code input calls the final createRoast mutation", async () => {
  const file = new URL("../components/home/hero-code-input.tsx", import.meta.url);
  const source = await readFile(file, "utf8");

  assert.match(source, /trpc\.roastReports\.createRoast/);
  assert.doesNotMatch(source, /createMockRoast/);
});
```

- [ ] **Step 2: Run the focused test to verify it fails**

Run: `node --import tsx --test src/trpc/routers/roast-reports.test.ts src/components/home/hero-code-input.test.ts`
Expected: FAIL because the UI/router still use the old mutation or lack the error-state contract.

- [ ] **Step 3: Implement the minimal UI and route contract updates**

- Update `src/components/home/hero-code-input.tsx` to use `trpc.roastReports.createRoast.mutationOptions()`.
- Create `src/components/roast-result/error-state.tsx` for a dedicated failure state with the existing visual language and a back-home CTA.
- Update `src/app/(app)/roast/[id]/page.tsx` to branch on `status === "error"`.
- Extend `src/trpc/types.ts` with a failed/error route-state alias if that makes component typing cleaner.

Representative error state component:

```tsx
import Link from "next/link";

interface RoastResultErrorStateProps {
  message: string;
  routeId: string;
}

export function RoastResultErrorState({ message, routeId }: RoastResultErrorStateProps) {
  return (
    <main className="min-h-[calc(100vh-56px)] bg-[#0A0A0A] text-[#FAFAFA]">
      <div className="mx-auto flex w-full max-w-[960px] flex-col gap-6 px-4 py-16 sm:px-6">
        <div className="border border-[#2A2A2A] bg-[#050505] px-6 py-8 sm:px-8 sm:py-10">
          <p className="text-xs text-[#EF4444] [font-family:var(--font-jetbrains-mono)]">$ roast_status</p>
          <h1 className="mt-4 text-3xl font-bold [font-family:var(--font-jetbrains-mono)] sm:text-4xl">roast failed.</h1>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-[#6B7280] [font-family:var(--font-ibm-plex-mono)]">
            {message} <code>{routeId}</code>
          </p>
          <div className="mt-8 flex gap-3">
            <Link href="/">$ back_home</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
```

- [ ] **Step 4: Run the focused tests to verify they pass**

Run: `node --import tsx --test src/trpc/routers/roast-reports.test.ts src/components/home/hero-code-input.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/components/home/hero-code-input.tsx src/components/home/hero-code-input.test.ts src/app/(app)/roast/[id]/page.tsx src/components/roast-result/error-state.tsx src/components/roast-result/index.ts src/trpc/types.ts src/trpc/routers/roast-reports.test.ts
git commit -m "feat: surface ai roast status and error states"
```

## Task 5: Verify the Full AI Roast Flow End-to-End

**Files:**
- Modify only if verification reveals issues in:
  - `.env.example`
  - `src/features/roast/server/*.ts`
  - `src/trpc/routers/roast-reports.ts`
  - `src/components/home/hero-code-input.tsx`
  - `src/app/(app)/roast/[id]/page.tsx`
  - `src/components/roast-result/error-state.tsx`

- [ ] **Step 1: Verify local prerequisites**

Confirm or prepare the local environment:

- `.env` contains `DATABASE_URL`
- `.env` contains `OPENAI_API_KEY` if provider-path verification is desired
- optional: `.env` contains `OPENAI_MODEL` or defaults are acceptable
- Run `npm run db:up`
- Run `npm run db:migrate`

If provider-path verification is not possible locally, explicitly note that the fallback-path verification will still be executed.

- [ ] **Step 2: Run formatting**

Run: `npm run format`
Expected: files are formatted without errors

- [ ] **Step 3: Run static checks**

Run: `npm run check`
Expected: PASS

- [ ] **Step 4: Run the production build**

Run: `npm run build`
Expected: PASS

- [ ] **Step 5: Run focused regression tests**

Run: `node --import tsx --test src/features/roast/server/mock-generator.test.ts src/features/roast/server/normalizer.test.ts src/features/roast/server/orchestrator.test.ts src/features/roast/server/persistence.test.ts src/trpc/routers/roast-reports.test.ts src/components/home/hero-code-input.test.ts`
Expected: PASS

- [ ] **Step 6: Manually verify the roast flow**

Run: `npm run dev`

Manual verification checklist:

- Open `http://localhost:3000/`
- Submit code in `honest` mode and confirm the route navigates to `/roast/<id>`
- Submit code in `full_roast` mode and confirm the route navigates similarly
- Confirm the processing state appears first when generation is not instant
- Confirm the completed page still shows score, verdict, issues, and suggested fix sections
- If `OPENAI_API_KEY` is configured, confirm provider metadata/persisted result indicates the real provider path was used
- Remove or disable the AI key locally and confirm the same user flow still works through mock fallback
- Force provider failure (for example invalid key) and confirm the fallback path still completes, or if fallback is intentionally broken in a controlled test, confirm the route renders the error state instead of polling forever
- Confirm `share roast` remains inactive/unchanged

- [ ] **Step 7: Commit only if verification required follow-up fixes**

```bash
git add .env.example src/features/roast/server src/trpc/routers/roast-reports.ts src/trpc/routers/roast-reports.test.ts src/trpc/types.ts src/components/home/hero-code-input.tsx src/components/home/hero-code-input.test.ts src/app/(app)/roast/[id]/page.tsx src/components/roast-result/error-state.tsx src/components/roast-result/index.ts
git commit -m "fix: finalize ai roast creation flow"
```

If no extra fixes were needed after verification, do not create an empty commit.

## Notes for the Implementer

- Prefer DB status `failed` and UI status `error` mapping rather than introducing a schema migration unless a real implementation blocker forces the enum change.
- Keep all raw provider output behind the normalizer; the roast page must never consume provider JSON directly.
- Preserve the current roast result page structure; this feature changes how the data is generated, not what the user fundamentally sees.
- Keep the router slim: data shaping for the page may stay there, but provider calling, prompt building, normalization, and fallback selection belong in the new server layer.
