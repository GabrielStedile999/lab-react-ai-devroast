import assert from "node:assert/strict";
import test from "node:test";

import { createRoastPersistence } from "./persistence";

const roastInput = {
  language: "typescript",
  mode: "honest",
  sourceCode: [
    "function greet(name: string) {",
    '  return "hello " + name;',
    "}",
  ].join("\n"),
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
      category: "readability",
      description: "A named variable would make the message clearer.",
      severity: "warning",
      title: "inline string building",
    },
  ],
  improvedCode: [
    "function greet(name: string) {",
    '  const message = "hello " + name;',
    "  return message;",
    "}",
  ].join("\n"),
  score: 6.4,
  summary:
    "The snippet works, but a small cleanup would make it easier to maintain.",
  verdict: "salvageable",
  verdictQuote: '"not a disaster, just a draft that escaped early."',
} as const;

test("createRoastPersistence creates a pending report and stores submission metadata", async () => {
  const persistence = createRoastPersistence({
    makePublicId: () => "route-fixed",
    now: () => new Date("2026-03-24T12:00:00.000Z"),
  });

  const created = await persistence.createPendingReport(roastInput);
  const snapshot = await persistence.getReportByRouteId(created.routeId);

  assert.deepEqual(created, { routeId: "route-fixed" });
  assert.equal(snapshot?.report.status, "pending");
  assert.equal(snapshot?.submission.charCount, roastInput.sourceCode.length);
  assert.equal(snapshot?.submission.lineCount, 3);
  assert.equal(snapshot?.submission.mode, "honest");
  assert.equal(snapshot?.submission.publicId, "route-fixed");
});

test("createRoastPersistence allows only one caller to claim pending generation", async () => {
  const persistence = createRoastPersistence({
    makePublicId: () => "route-fixed",
    now: () => new Date("2026-03-24T12:00:00.000Z"),
  });

  await persistence.createPendingReport(roastInput);

  const [firstClaim, secondClaim] = await Promise.all([
    persistence.claimPendingGeneration("route-fixed"),
    persistence.claimPendingGeneration("route-fixed"),
  ]);

  assert.deepEqual([firstClaim.didClaim, secondClaim.didClaim].sort(), [
    false,
    true,
  ]);
  assert.equal(firstClaim.report.id, secondClaim.report.id);
  assert.equal(firstClaim.report.status, "processing");
  assert.equal(secondClaim.report.status, "processing");
});

test("createRoastPersistence persists completed roast artifacts for the claimed report", async () => {
  const persistence = createRoastPersistence({
    makePublicId: () => "route-fixed",
    now: () => new Date("2026-03-24T12:00:00.000Z"),
  });

  await persistence.createPendingReport(roastInput);
  const claimed = await persistence.claimPendingGeneration("route-fixed");

  assert.equal(claimed.didClaim, true);

  await persistence.completeReport({
    model: "gpt-4.1-mini",
    provider: "openai",
    providerPayload: { provider: true },
    reportId: claimed.report.id,
    roast: completedRoast,
  });

  const snapshot = await persistence.getReportByRouteId("route-fixed");

  assert.equal(snapshot?.report.status, "completed");
  assert.equal(snapshot?.report.model, "gpt-4.1-mini");
  assert.equal(snapshot?.report.provider, "openai");
  assert.equal(snapshot?.report.score, "6.4");
  assert.equal(snapshot?.details.findings.length, 1);
  assert.equal(snapshot?.details.diffLines.length, 1);
});

test("createRoastPersistence keeps the failed database status for UI error mapping", async () => {
  const persistence = createRoastPersistence({
    makePublicId: () => "route-fixed",
    now: () => new Date("2026-03-24T12:00:00.000Z"),
  });

  await persistence.createPendingReport(roastInput);
  const claimed = await persistence.claimPendingGeneration("route-fixed");

  await persistence.failReport({
    errorMessage: "Provider and fallback both failed.",
    model: "mock-v1",
    provider: "mock",
    providerPayload: { fallbackReason: "Provider timed out." },
    reportId: claimed.report.id,
  });

  const snapshot = await persistence.getReportByRouteId("route-fixed");

  assert.equal(
    snapshot?.report.errorMessage,
    "Provider and fallback both failed.",
  );
  assert.equal(snapshot?.report.status, "failed");
  assert.equal(snapshot?.report.provider, "mock");
});
