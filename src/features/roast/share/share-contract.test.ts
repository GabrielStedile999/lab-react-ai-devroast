import assert from "node:assert/strict";
import test from "node:test";

import type {
  RoastPersistence,
  RoastReportSnapshot,
} from "@/features/roast/server";

import {
  mapRoastSnapshotToShareContract,
  resolveSharedRoastBySlug,
} from "./share-contract";

const submission = {
  authorName: "private author",
  charCount: 120,
  createdAt: new Date("2026-03-24T12:00:00.000Z"),
  id: "submission-1",
  inputMethod: "paste",
  language: "typescript",
  lineCount: 4,
  mode: "full_roast",
  publicId: "route-fixed",
  sessionId: "session-secret",
  sourceCode: "const answer = 42;",
  sourceHash: "hash-secret",
  updatedAt: new Date("2026-03-24T12:00:00.000Z"),
  visibility: "private",
} as const;

const baseSnapshot = {
  details: {
    diffLines: [],
    findings: [],
  },
  report: {
    completedAt: new Date("2026-03-24T12:01:00.000Z"),
    createdAt: new Date("2026-03-24T12:00:00.000Z"),
    errorMessage: null,
    id: "report-1",
    improvedCode: "const answer = 42;",
    model: "gpt-4.1-mini",
    provider: "openai",
    providerPayload: { internal: true },
    publishedAt: null,
    score: "7.2",
    shareSlug: "shared-roast",
    shortHeadline: "the types survived, barely.",
    startedAt: new Date("2026-03-24T12:00:05.000Z"),
    status: "completed",
    submissionId: submission.id,
    summary: "Small cleanup, much better posture.",
    updatedAt: new Date("2026-03-24T12:01:00.000Z"),
    verdict: "solid",
  },
  submission,
} satisfies RoastReportSnapshot;

function createPersistence(
  snapshot: RoastReportSnapshot | null,
): RoastPersistence {
  return {
    claimPendingGeneration: async () => {
      throw new Error("not implemented in share tests");
    },
    completeReport: async () => undefined,
    createPendingReport: async () => ({ routeId: "route-fixed" }),
    failReport: async () => undefined,
    getReportByRouteId: async () => null,
    getReportByShareSlug: async () => snapshot,
  };
}

test("completed reports map to the share-safe payload", () => {
  const result = mapRoastSnapshotToShareContract(baseSnapshot);

  assert.deepEqual(result, {
    description: "Small cleanup, much better posture.",
    languageLabel: "typescript",
    lineCount: 4,
    score: 7.2,
    shareSlug: "shared-roast",
    verdict: "solid",
    verdictQuote: '"the types survived, barely."',
  });
});

test("private and internal report fields are not exposed in the share-safe payload", () => {
  const result = mapRoastSnapshotToShareContract(baseSnapshot);

  assert.ok(result);
  assert.equal("provider" in result, false);
  assert.equal("providerPayload" in result, false);
  assert.equal("sessionId" in result, false);
  assert.equal("sourceCode" in result, false);
  assert.equal("submissionId" in result, false);
  assert.equal("reportId" in result, false);
  assert.equal("authorName" in result, false);
});

test("missing, missing-share-slug, and non-completed reports resolve to null", async () => {
  assert.equal(mapRoastSnapshotToShareContract(null), null);
  assert.equal(
    mapRoastSnapshotToShareContract({
      ...baseSnapshot,
      report: {
        ...baseSnapshot.report,
        shareSlug: null,
      },
    }),
    null,
  );
  assert.equal(
    mapRoastSnapshotToShareContract({
      ...baseSnapshot,
      report: {
        ...baseSnapshot.report,
        completedAt: null,
        status: "processing",
      },
    }),
    null,
  );

  const result = await resolveSharedRoastBySlug("missing-roast", {
    persistence: createPersistence(null),
  });

  assert.equal(result, null);
});
