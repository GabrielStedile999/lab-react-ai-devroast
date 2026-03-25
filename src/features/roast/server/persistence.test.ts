import assert from "node:assert/strict";
import test from "node:test";

import type { invariantDb } from "@/db";

import {
  createDatabaseRoastPersistence,
  createDatabaseRoastShareLookup,
  createRoastPersistence,
} from "./persistence";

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
    roast: {
      ...completedRoast,
      diffLines: [...completedRoast.diffLines],
      findings: [...completedRoast.findings],
    },
  });

  const snapshot = await persistence.getReportByRouteId("route-fixed");

  assert.equal(snapshot?.report.status, "completed");
  assert.equal(snapshot?.report.model, "gpt-4.1-mini");
  assert.equal(snapshot?.report.provider, "openai");
  assert.equal(snapshot?.report.score, "6.4");
  assert.equal(snapshot?.details.findings.length, 1);
  assert.equal(snapshot?.details.diffLines.length, 1);
});

test("createRoastPersistence assigns a stable share slug when a roast completes", async () => {
  const persistence = createRoastPersistence({
    makePublicId: () => "route-fixed",
    makeShareSlug: () => "share-fixed",
    now: () => new Date("2026-03-24T12:00:00.000Z"),
  });

  await persistence.createPendingReport(roastInput);
  const claimed = await persistence.claimPendingGeneration("route-fixed");

  await persistence.completeReport({
    model: "gpt-4.1-mini",
    provider: "openai",
    providerPayload: { provider: true },
    reportId: claimed.report.id,
    roast: {
      ...completedRoast,
      diffLines: [...completedRoast.diffLines],
      findings: [...completedRoast.findings],
    },
  });

  const snapshot = await persistence.getReportByRouteId("route-fixed");

  assert.equal(snapshot?.report.shareSlug, "share-fixed");
});

test("createRoastPersistence preserves an existing share slug", async () => {
  const persistence = createRoastPersistence({
    makePublicId: () => "route-fixed",
    makeShareSlug: (() => {
      const shareSlugs = ["first-share-slug", "second-share-slug"];

      return () => shareSlugs.shift() ?? "share-fallback";
    })(),
    now: () => new Date("2026-03-24T12:00:00.000Z"),
  });

  await persistence.createPendingReport(roastInput);
  const claimed = await persistence.claimPendingGeneration("route-fixed");

  await persistence.completeReport({
    model: "gpt-4.1-mini",
    provider: "openai",
    providerPayload: { provider: true },
    reportId: claimed.report.id,
    roast: {
      ...completedRoast,
      diffLines: [...completedRoast.diffLines],
      findings: [...completedRoast.findings],
    },
  });

  const firstSnapshot = await persistence.getReportByRouteId("route-fixed");

  assert.equal(firstSnapshot?.report.shareSlug, "first-share-slug");

  await persistence.completeReport({
    model: "gpt-4.1-mini",
    provider: "openai",
    providerPayload: { provider: true, rerun: true },
    reportId: claimed.report.id,
    roast: {
      ...completedRoast,
      diffLines: [...completedRoast.diffLines],
      findings: [...completedRoast.findings],
    },
  });

  const secondSnapshot = await persistence.getReportByRouteId("route-fixed");

  assert.equal(secondSnapshot?.report.shareSlug, "first-share-slug");
  assert.equal(
    secondSnapshot?.report.shareSlug,
    firstSnapshot?.report.shareSlug,
  );
});

test("createRoastPersistence retries share slug generation collisions", async () => {
  const persistence = createRoastPersistence({
    makePublicId: (() => {
      const routeIds = ["route-first", "route-second"];

      return () => routeIds.shift() ?? "route-next";
    })(),
    makeShareSlug: (() => {
      const shareSlugs = ["shared-slug", "shared-slug", "unique-slug"];

      return () => shareSlugs.shift() ?? "unused-slug";
    })(),
    now: () => new Date("2026-03-24T12:00:00.000Z"),
  });

  await persistence.createPendingReport(roastInput);
  await persistence.createPendingReport(roastInput);

  const firstClaim = await persistence.claimPendingGeneration("route-first");
  const secondClaim = await persistence.claimPendingGeneration("route-second");

  await persistence.completeReport({
    model: "gpt-4.1-mini",
    provider: "openai",
    providerPayload: { provider: true },
    reportId: firstClaim.report.id,
    roast: {
      ...completedRoast,
      diffLines: [...completedRoast.diffLines],
      findings: [...completedRoast.findings],
    },
  });

  await persistence.completeReport({
    model: "gpt-4.1-mini",
    provider: "openai",
    providerPayload: { provider: true, retry: true },
    reportId: secondClaim.report.id,
    roast: {
      ...completedRoast,
      diffLines: [...completedRoast.diffLines],
      findings: [...completedRoast.findings],
    },
  });

  const firstSnapshot = await persistence.getReportByRouteId("route-first");
  const secondSnapshot = await persistence.getReportByRouteId("route-second");

  assert.equal(firstSnapshot?.report.shareSlug, "shared-slug");
  assert.equal(secondSnapshot?.report.shareSlug, "unique-slug");
  assert.notEqual(
    secondSnapshot?.report.shareSlug,
    firstSnapshot?.report.shareSlug,
  );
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

test("createDatabaseRoastPersistence wraps pending submission and report creation in one transaction", async () => {
  const insertedSubmissions: unknown[] = [];
  const insertedReports: unknown[] = [];
  let insertCalls = 0;

  interface FakeDatabase {
    insert(table: { _: { name: string } }): {
      values(value: unknown): unknown;
    };
    transaction<T>(callback: (tx: FakeDatabase) => Promise<T>): Promise<T>;
  }

  function createInsertBuilder(tableName: "submissions" | "reports") {
    return {
      values(value: unknown) {
        if (tableName === "reports") {
          throw new Error("report insert failed");
        }

        insertedSubmissions.push(value);

        return {
          returning() {
            return [{ id: "submission-1" }];
          },
        };
      },
    };
  }

  const fakeDatabase: FakeDatabase = {
    async transaction<T>(callback: (tx: FakeDatabase) => Promise<T>) {
      const submissionSnapshot = insertedSubmissions.slice();
      const reportSnapshot = insertedReports.slice();

      try {
        return await callback(fakeDatabase as never);
      } catch (error) {
        insertedSubmissions.splice(
          0,
          insertedSubmissions.length,
          ...submissionSnapshot,
        );
        insertedReports.splice(0, insertedReports.length, ...reportSnapshot);
        throw error;
      }
    },
    insert() {
      insertCalls += 1;

      if (insertCalls === 1) {
        return createInsertBuilder("submissions");
      }

      insertedReports.push("roast_reports");

      return createInsertBuilder("reports");
    },
  };

  const persistence = createDatabaseRoastPersistence({
    database: fakeDatabase as unknown as ReturnType<typeof invariantDb>,
    makePublicId: () => "route-fixed",
    now: () => new Date("2026-03-24T12:00:00.000Z"),
  });

  await assert.rejects(() => persistence.createPendingReport(roastInput), {
    message: "report insert failed",
  });

  assert.deepEqual(insertedSubmissions, []);
  assert.deepEqual(insertedReports, []);
});

test("createDatabaseRoastPersistence uses the injected database for report detail reads", async () => {
  let selectCalls = 0;
  const fakeRecord = {
    report: {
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
      shareSlug: null as string | null,
      shortHeadline: null,
      startedAt: null,
      status: "pending",
      submissionId: "submission-1",
      summary: null,
      updatedAt: new Date("2026-03-24T12:00:00.000Z"),
      verdict: null,
    },
    submission: {
      authorName: null,
      charCount: roastInput.sourceCode.length,
      createdAt: new Date("2026-03-24T12:00:00.000Z"),
      id: "submission-1",
      inputMethod: "paste",
      language: "typescript",
      lineCount: 3,
      mode: "honest",
      publicId: "route-fixed",
      sessionId: null,
      sourceCode: roastInput.sourceCode,
      sourceHash: "hash",
      updatedAt: new Date("2026-03-24T12:00:00.000Z"),
      visibility: "private",
    },
  };

  const fakeDatabase = {
    select() {
      selectCalls += 1;

      return {
        from() {
          if (selectCalls === 1) {
            return {
              innerJoin() {
                return {
                  where() {
                    return {
                      orderBy() {
                        return {
                          limit() {
                            return [fakeRecord];
                          },
                        };
                      },
                    };
                  },
                };
              },
            };
          }

          return {
            where() {
              return {
                orderBy() {
                  return selectCalls === 2
                    ? [
                        {
                          category: "readability",
                          createdAt: new Date("2026-03-24T12:00:00.000Z"),
                          description:
                            "A named variable would make the message clearer.",
                          endColumn: null,
                          endLine: null,
                          id: "finding-1",
                          orderIndex: 0,
                          reportId: "report-1",
                          severity: "warning",
                          startColumn: null,
                          startLine: null,
                          title: "inline string building",
                        },
                      ]
                    : [
                        {
                          content: "function greet(name: string) {",
                          createdAt: new Date("2026-03-24T12:00:00.000Z"),
                          id: "diff-1",
                          lineType: "context",
                          newLineNumber: 1,
                          oldLineNumber: 1,
                          orderIndex: 0,
                          reportId: "report-1",
                        },
                      ];
                },
              };
            },
          };
        },
      };
    },
  };

  const persistence = createDatabaseRoastPersistence({
    database: fakeDatabase as unknown as ReturnType<typeof invariantDb>,
  });

  const snapshot = await persistence.getReportByRouteId("route-fixed");

  assert.equal(snapshot?.report.id, "report-1");
  assert.equal(snapshot?.details.findings[0]?.id, "finding-1");
  assert.equal(snapshot?.details.diffLines[0]?.id, "diff-1");
});

test("createDatabaseRoastPersistence lazily backfills missing share slugs for completed reports", async () => {
  let selectCalls = 0;
  let updatedShareSlug: string | null = null;
  const fakeRecord = {
    report: {
      completedAt: new Date("2026-03-24T12:01:00.000Z"),
      createdAt: new Date("2026-03-24T12:00:00.000Z"),
      errorMessage: null,
      id: "report-1",
      improvedCode: completedRoast.improvedCode,
      model: "gpt-4.1-mini",
      provider: "openai",
      providerPayload: { provider: true },
      publishedAt: null,
      score: "6.4",
      shareSlug: null as string | null,
      shortHeadline: "not a disaster, just a draft that escaped early.",
      startedAt: new Date("2026-03-24T12:00:30.000Z"),
      status: "completed",
      submissionId: "submission-1",
      summary: completedRoast.summary,
      updatedAt: new Date("2026-03-24T12:01:00.000Z"),
      verdict: completedRoast.verdict,
    },
    submission: {
      authorName: null,
      charCount: roastInput.sourceCode.length,
      createdAt: new Date("2026-03-24T12:00:00.000Z"),
      id: "submission-1",
      inputMethod: "paste",
      language: "typescript",
      lineCount: 3,
      mode: "honest",
      publicId: "route-fixed",
      sessionId: null,
      sourceCode: roastInput.sourceCode,
      sourceHash: "hash",
      updatedAt: new Date("2026-03-24T12:00:00.000Z"),
      visibility: "private",
    },
  };

  const fakeDatabase = {
    update() {
      return {
        set(value: { shareSlug: string }) {
          updatedShareSlug = value.shareSlug;
          fakeRecord.report.shareSlug = value.shareSlug;

          return {
            where() {
              return {
                returning() {
                  return [{ shareSlug: value.shareSlug }];
                },
              };
            },
          };
        },
      };
    },
    select() {
      selectCalls += 1;

      return {
        from() {
          if (selectCalls === 1) {
            return {
              innerJoin() {
                return {
                  where() {
                    return {
                      orderBy() {
                        return {
                          limit() {
                            return [fakeRecord];
                          },
                        };
                      },
                    };
                  },
                };
              },
            };
          }

          if (selectCalls === 2) {
            return {
              where() {
                return {
                  limit() {
                    return [fakeRecord.report];
                  },
                };
              },
            };
          }

          return {
            where() {
              return {
                orderBy() {
                  return [];
                },
              };
            },
          };
        },
      };
    },
  };

  const persistence = createDatabaseRoastPersistence({
    database: fakeDatabase as unknown as ReturnType<typeof invariantDb>,
    makeShareSlug: () => "backfilled-share-slug",
    now: () => new Date("2026-03-24T12:02:00.000Z"),
  });

  const snapshot = await persistence.getReportByRouteId("route-fixed");

  assert.equal(updatedShareSlug, "backfilled-share-slug");
  assert.equal(snapshot?.report.shareSlug, "backfilled-share-slug");
});

test("createDatabaseRoastShareLookup selects only public share fields", async () => {
  let selectedFields: Record<string, unknown> | null = null;

  const fakeDatabase = {
    select(fields: Record<string, unknown>) {
      selectedFields = fields;

      return {
        from() {
          return {
            innerJoin() {
              return {
                where() {
                  return {
                    limit() {
                      return [
                        {
                          description: completedRoast.summary,
                          languageLabel: "typescript",
                          lineCount: 3,
                          score: "6.4",
                          shareSlug: "share-fixed",
                          shortHeadline:
                            "not a disaster, just a draft that escaped early.",
                          verdict: completedRoast.verdict,
                        },
                      ];
                    },
                  };
                },
              };
            },
          };
        },
      };
    },
  };

  const lookup = createDatabaseRoastShareLookup({
    database: fakeDatabase as unknown as ReturnType<typeof invariantDb>,
  });

  const record = await lookup.getSharedRoastBySlug("share-fixed");

  assert.deepEqual(Object.keys(selectedFields ?? {}).sort(), [
    "description",
    "languageLabel",
    "lineCount",
    "score",
    "shareSlug",
    "shortHeadline",
    "verdict",
  ]);
  assert.deepEqual(record, {
    description: completedRoast.summary,
    languageLabel: "typescript",
    lineCount: 3,
    score: 6.4,
    shareSlug: "share-fixed",
    verdict: completedRoast.verdict,
    verdictQuote: '"not a disaster, just a draft that escaped early."',
  });
});
