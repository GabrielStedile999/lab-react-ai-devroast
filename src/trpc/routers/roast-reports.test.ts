import assert from "node:assert/strict";
import test from "node:test";

import type {
  OrchestratedRoastResult,
  PendingGenerationClaim,
  RoastPersistence,
  RoastReportSnapshot,
} from "@/features/roast/server";

import { createRoastReportsRouter } from "./roast-reports";

const submission = {
  authorName: null,
  charCount: 58,
  createdAt: new Date("2026-03-24T12:00:00.000Z"),
  id: "submission-1",
  inputMethod: "paste",
  language: "typescript",
  lineCount: 4,
  mode: "full_roast",
  publicId: "route-fixed",
  sessionId: null,
  sourceCode: [
    "function greet(name: string) {",
    '  var message = "hello " + name;',
    "  return message;",
    "}",
  ].join("\n"),
  sourceHash: "hash",
  updatedAt: new Date("2026-03-24T12:00:00.000Z"),
  visibility: "private",
} as const;

const baseReport = {
  completedAt: null,
  createdAt: new Date("2026-03-24T12:00:00.000Z"),
  errorMessage: null,
  id: "report-1",
  improvedCode: null,
  model: null,
  provider: null,
  providerPayload: null,
  publishedAt: null,
  score: null,
  shareSlug: null,
  shortHeadline: null,
  startedAt: null,
  status: "pending",
  submissionId: submission.id,
  summary: null,
  updatedAt: new Date("2026-03-24T12:00:00.000Z"),
  verdict: null,
} as const;

const completedRoast = {
  diffLines: [
    {
      content: "function greet(name: string) {",
      lineType: "context",
      newLineNumber: 1,
      oldLineNumber: 1,
    },
  ],
  findings: [
    {
      category: "style",
      description: "Use const.",
      severity: "warning",
      title: "modern declarations",
    },
  ],
  improvedCode: [
    "function greet(name: string) {",
    '  const message = "hello " + name;',
    "  return message;",
    "}",
  ].join("\n"),
  score: 7.2,
  summary: "Small cleanup, much better posture.",
  verdict: "solid",
  verdictQuote: '"the rewrite saved this from avoidable embarrassment."',
} as const;

function createSnapshot(
  status: "pending" | "processing" | "completed" | "failed",
  overrides?: Partial<RoastReportSnapshot["report"]>,
): RoastReportSnapshot {
  return {
    details: {
      diffLines: [],
      findings: [],
    },
    report: {
      ...baseReport,
      ...overrides,
      status,
    },
    submission,
  };
}

function createClaim(
  snapshot: RoastReportSnapshot,
  didClaim: boolean,
): PendingGenerationClaim {
  return {
    ...snapshot,
    didClaim,
  };
}

test("roastReports.createRoast returns the pending route id", async () => {
  const inputs: unknown[] = [];
  const persistence: RoastPersistence = {
    claimPendingGeneration: async () =>
      createClaim(createSnapshot("pending"), false),
    completeReport: async () => undefined,
    createPendingReport: async (input) => {
      inputs.push(input);
      return { routeId: "route-created" };
    },
    failReport: async () => undefined,
    getReportByRouteId: async () => null,
    getReportByShareSlug: async () => null,
  };
  const caller = createRoastReportsRouter({ persistence }).createCaller({});

  const result = await caller.createRoast({
    language: "typescript",
    mode: "full_roast",
    sourceCode: "const answer = 42;",
  });

  assert.deepEqual(result, { routeId: "route-created" });
  assert.deepEqual(inputs, [
    {
      language: "typescript",
      mode: "full_roast",
      sourceCode: "const answer = 42;",
    },
  ]);
});

test("roastReports.getByRouteId exposes processing as a public route state", async () => {
  const persistence: RoastPersistence = {
    claimPendingGeneration: async () =>
      createClaim(
        createSnapshot("processing", {
          startedAt: new Date("2026-03-24T12:00:01.000Z"),
        }),
        false,
      ),
    completeReport: async () => undefined,
    createPendingReport: async () => ({ routeId: "route-fixed" }),
    failReport: async () => undefined,
    getReportByRouteId: async () => createSnapshot("processing"),
    getReportByShareSlug: async () => null,
  };
  const caller = createRoastReportsRouter({ persistence }).createCaller({});

  const state = await caller.getByRouteId({ id: "route-fixed" });

  assert.deepEqual(state, {
    pollAfterMs: 1000,
    routeId: "route-fixed",
    status: "processing",
  });
});

test("roastReports.getByRouteId returns null when no report exists", async () => {
  const persistence: RoastPersistence = {
    claimPendingGeneration: async () =>
      createClaim(createSnapshot("pending"), false),
    completeReport: async () => undefined,
    createPendingReport: async () => ({ routeId: "route-fixed" }),
    failReport: async () => undefined,
    getReportByRouteId: async () => null,
    getReportByShareSlug: async () => null,
  };
  const caller = createRoastReportsRouter({ persistence }).createCaller({});

  const state = await caller.getByRouteId({ id: "missing-route" });

  assert.equal(state, null);
});

test("roastReports.getByRouteId exposes completed roast payload as a public route state", async () => {
  const completedSnapshot = createSnapshot("completed", {
    completedAt: new Date("2026-03-24T12:00:05.000Z"),
    improvedCode: completedRoast.improvedCode,
    model: "gpt-4.1-mini",
    provider: "openai",
    score: "7.2",
    shortHeadline: "the rewrite saved this from avoidable embarrassment.",
    summary: completedRoast.summary,
    verdict: completedRoast.verdict,
  });
  completedSnapshot.details = {
    diffLines: [
      {
        content: "function greet(name: string) {",
        createdAt: new Date("2026-03-24T12:00:05.000Z"),
        id: "diff-1",
        lineType: "context",
        newLineNumber: 1,
        oldLineNumber: 1,
        orderIndex: 0,
        reportId: "report-1",
      },
    ],
    findings: [
      {
        category: "style",
        createdAt: new Date("2026-03-24T12:00:05.000Z"),
        description: "Use const.",
        endColumn: null,
        endLine: null,
        id: "finding-1",
        orderIndex: 0,
        reportId: "report-1",
        severity: "warning",
        startColumn: null,
        startLine: null,
        title: "modern declarations",
      },
    ],
  };

  const persistence: RoastPersistence = {
    claimPendingGeneration: async () =>
      createClaim(
        createSnapshot("processing", {
          startedAt: new Date("2026-03-24T12:00:01.000Z"),
        }),
        true,
      ),
    completeReport: async () => undefined,
    createPendingReport: async () => ({ routeId: "route-fixed" }),
    failReport: async () => undefined,
    getReportByRouteId: async () => completedSnapshot,
    getReportByShareSlug: async () => null,
  };
  const caller = createRoastReportsRouter({
    orchestrateRoast: async () =>
      ({
        model: "gpt-4.1-mini",
        provider: "openai",
        providerPayload: { provider: true },
        roast: {
          ...completedRoast,
          diffLines: [...completedRoast.diffLines],
          findings: [...completedRoast.findings],
        },
      }) satisfies OrchestratedRoastResult,
    persistence,
  }).createCaller({});

  const state = await caller.getByRouteId({ id: "route-fixed" });

  assert.deepEqual(state, {
    roast: {
      code: submission.sourceCode,
      codeFilename: "your_submission.ts",
      codeLanguage: "typescript",
      diffFilename: "your_submission.ts -> improved_code.ts",
      diffLines: [
        {
          code: "function greet(name: string) {",
          id: "diff-1",
          variant: "context",
        },
      ],
      id: "route-fixed",
      issues: [
        {
          description: "Use const.",
          id: "finding-1",
          title: "modern declarations",
          tone: "warning",
        },
      ],
      languageLabel: "typescript",
      lineCount: 4,
      score: 7.2,
      verdict: "solid",
      verdictQuote: '"the rewrite saved this from avoidable embarrassment."',
    },
    status: "completed",
  });
});

test("roastReports.getByRouteId exposes the persisted error message as a public route state", async () => {
  const failedSnapshot = createSnapshot("failed", {
    errorMessage:
      "The AI roast is unavailable right now. Try again in a minute.",
    provider: "mock",
  });
  const persistence: RoastPersistence = {
    claimPendingGeneration: async () =>
      createClaim(
        createSnapshot("processing", {
          startedAt: new Date("2026-03-24T12:00:01.000Z"),
        }),
        true,
      ),
    completeReport: async () => undefined,
    createPendingReport: async () => ({ routeId: "route-fixed" }),
    failReport: async () => undefined,
    getReportByRouteId: async () => failedSnapshot,
    getReportByShareSlug: async () => null,
  };
  const caller = createRoastReportsRouter({
    orchestrateRoast: async () => {
      throw new Error("Provider and fallback both failed.");
    },
    persistence,
  }).createCaller({});

  const state = await caller.getByRouteId({ id: "route-fixed" });

  assert.deepEqual(state, {
    message: "The AI roast is unavailable right now. Try again in a minute.",
    routeId: "route-fixed",
    status: "error",
  });
});
