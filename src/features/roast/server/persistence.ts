import { createHash, randomUUID } from "node:crypto";

import { and, desc, eq } from "drizzle-orm";

import { invariantDb } from "@/db";
import type {
  LlmProvider,
  ProgrammingLanguage,
  RoastDiffLine,
  RoastFinding,
  RoastMode,
  RoastReport,
  RoastSubmission,
} from "@/db/schema";
import {
  roastDiffLines,
  roastFindings,
  roastReports,
  roastSubmissions,
} from "@/db/schema";
import type {
  RoastGenerationInput,
  RoastGenerationOutput,
} from "@/features/roast/server/contracts";

interface RoastPersistenceOptions {
  database?: ReturnType<typeof invariantDb>;
  makePublicId?: () => string;
  now?: () => Date;
}

export interface RoastReportDetails {
  diffLines: RoastDiffLine[];
  findings: RoastFinding[];
}

export interface RoastReportSnapshot {
  details: RoastReportDetails;
  report: RoastReport;
  submission: RoastSubmission;
}

export interface PendingGenerationClaim extends RoastReportSnapshot {
  didClaim: boolean;
}

interface CompleteReportArgs {
  model: string | null;
  provider: LlmProvider;
  providerPayload: unknown;
  reportId: string;
  roast: RoastGenerationOutput;
}

interface FailReportArgs {
  errorMessage: string;
  model: string | null;
  provider: LlmProvider;
  providerPayload: unknown;
  reportId: string;
}

interface RoastPersistence {
  claimPendingGeneration(routeId: string): Promise<PendingGenerationClaim>;
  completeReport(args: CompleteReportArgs): Promise<void>;
  createPendingReport(
    input: RoastGenerationInput,
  ): Promise<{ routeId: string }>;
  failReport(args: FailReportArgs): Promise<void>;
  getReportByRouteId(routeId: string): Promise<RoastReportSnapshot | null>;
}

function countLines(value: string) {
  return value.split("\n").length;
}

function defaultMakePublicId() {
  return createHash("sha256").update(randomUUID()).digest("hex").slice(0, 24);
}

function makeSourceHash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function cloneJsonValue<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function buildPendingSubmission(
  input: RoastGenerationInput,
  routeId: string,
  now: Date,
): RoastSubmission {
  return {
    authorName: null,
    charCount: input.sourceCode.length,
    createdAt: now,
    id: randomUUID(),
    inputMethod: "paste",
    language: input.language as ProgrammingLanguage,
    lineCount: countLines(input.sourceCode),
    mode: input.mode as RoastMode,
    publicId: routeId,
    sessionId: null,
    sourceCode: input.sourceCode,
    sourceHash: makeSourceHash(input.sourceCode),
    updatedAt: now,
    visibility: "private",
  };
}

function buildPendingReport(submissionId: string, now: Date): RoastReport {
  return {
    completedAt: null,
    createdAt: now,
    errorMessage: null,
    id: randomUUID(),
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
    submissionId,
    summary: null,
    updatedAt: now,
    verdict: null,
  };
}

function buildEmptyDetails(): RoastReportDetails {
  return {
    diffLines: [],
    findings: [],
  };
}

function createMemoryRoastPersistence(
  options: RoastPersistenceOptions = {},
): RoastPersistence {
  const now = options.now ?? (() => new Date());
  const makePublicId = options.makePublicId ?? defaultMakePublicId;
  const submissions = new Map<string, RoastSubmission>();
  const reports = new Map<string, RoastReport>();
  const details = new Map<string, RoastReportDetails>();
  const routeToReportIds = new Map<string, string[]>();

  async function getReportByRouteId(routeId: string) {
    const reportIds = routeToReportIds.get(routeId);
    const latestReportId = reportIds?.at(-1);

    if (!latestReportId) {
      return null;
    }

    const report = reports.get(latestReportId);

    if (!report) {
      return null;
    }

    const submission = submissions.get(report.submissionId);

    if (!submission) {
      return null;
    }

    return {
      details: cloneJsonValue(details.get(report.id) ?? buildEmptyDetails()),
      report: cloneJsonValue(report),
      submission: cloneJsonValue(submission),
    } satisfies RoastReportSnapshot;
  }

  return {
    async claimPendingGeneration(routeId) {
      const snapshot = await getReportByRouteId(routeId);

      if (!snapshot) {
        throw new Error(`Roast report not found for route ${routeId}.`);
      }

      let didClaim = false;
      const currentReport = reports.get(snapshot.report.id);

      if (currentReport?.status === "pending") {
        const claimedAt = now();

        reports.set(snapshot.report.id, {
          ...currentReport,
          startedAt: claimedAt,
          status: "processing",
          updatedAt: claimedAt,
        });
        didClaim = true;
      }

      return {
        ...(await getReportByRouteId(routeId)),
        didClaim,
      } as PendingGenerationClaim;
    },
    async completeReport(args) {
      const report = reports.get(args.reportId);

      if (!report) {
        throw new Error(`Roast report ${args.reportId} was not found.`);
      }

      const completedAt = now();
      reports.set(args.reportId, {
        ...report,
        completedAt,
        errorMessage: null,
        improvedCode: args.roast.improvedCode,
        model: args.model,
        provider: args.provider,
        providerPayload: cloneJsonValue(args.providerPayload),
        score: args.roast.score.toFixed(1),
        shortHeadline: args.roast.verdictQuote.slice(1, 140),
        status: "completed",
        summary: args.roast.summary,
        updatedAt: completedAt,
        verdict: args.roast.verdict,
      });
      details.set(args.reportId, {
        diffLines: args.roast.diffLines.map((line, index) => ({
          content: line.content,
          createdAt: completedAt,
          id: `diff-${index + 1}`,
          lineType: line.lineType,
          newLineNumber: line.newLineNumber,
          oldLineNumber: line.oldLineNumber,
          orderIndex: index,
          reportId: args.reportId,
        })),
        findings: args.roast.findings.map((finding, index) => ({
          category: finding.category,
          createdAt: completedAt,
          description: finding.description,
          endColumn: null,
          endLine: null,
          id: `finding-${index + 1}`,
          orderIndex: index,
          reportId: args.reportId,
          severity: finding.severity,
          startColumn: null,
          startLine: null,
          title: finding.title,
        })),
      });
    },
    async createPendingReport(input) {
      const createdAt = now();
      const routeId = makePublicId();
      const submission = buildPendingSubmission(input, routeId, createdAt);
      const report = buildPendingReport(submission.id, createdAt);

      submissions.set(submission.id, submission);
      reports.set(report.id, report);
      details.set(report.id, buildEmptyDetails());
      routeToReportIds.set(routeId, [
        ...(routeToReportIds.get(routeId) ?? []),
        report.id,
      ]);

      return { routeId };
    },
    async failReport(args) {
      const report = reports.get(args.reportId);

      if (!report) {
        throw new Error(`Roast report ${args.reportId} was not found.`);
      }

      const failedAt = now();
      reports.set(args.reportId, {
        ...report,
        errorMessage: args.errorMessage,
        model: args.model,
        provider: args.provider,
        providerPayload: cloneJsonValue(args.providerPayload),
        status: "failed",
        updatedAt: failedAt,
      });
    },
    getReportByRouteId,
  } satisfies RoastPersistence;
}

async function getDatabaseReportDetails(
  db: ReturnType<typeof invariantDb>,
  reportId: string,
) {
  const [findings, diffLines] = await Promise.all([
    db
      .select()
      .from(roastFindings)
      .where(eq(roastFindings.reportId, reportId))
      .orderBy(roastFindings.orderIndex),
    db
      .select()
      .from(roastDiffLines)
      .where(eq(roastDiffLines.reportId, reportId))
      .orderBy(roastDiffLines.orderIndex),
  ]);

  return {
    diffLines,
    findings,
  } satisfies RoastReportDetails;
}

export function createDatabaseRoastPersistence(
  options: RoastPersistenceOptions = {},
): RoastPersistence {
  const db = options.database ?? invariantDb();
  const now = options.now ?? (() => new Date());
  const makePublicId = options.makePublicId ?? defaultMakePublicId;

  return {
    async claimPendingGeneration(routeId) {
      const snapshot = await this.getReportByRouteId(routeId);

      if (!snapshot) {
        throw new Error(`Roast report not found for route ${routeId}.`);
      }

      let didClaim = false;

      if (snapshot.report.status === "pending") {
        const claimedAt = now();
        const claimedRows = await db
          .update(roastReports)
          .set({
            startedAt: claimedAt,
            status: "processing",
            updatedAt: claimedAt,
          })
          .where(
            and(
              eq(roastReports.id, snapshot.report.id),
              eq(roastReports.status, "pending"),
            ),
          )
          .returning({ id: roastReports.id });

        didClaim = claimedRows.length > 0;
      }

      const latestSnapshot = await this.getReportByRouteId(routeId);

      if (!latestSnapshot) {
        throw new Error(`Roast report not found for route ${routeId}.`);
      }

      return {
        ...latestSnapshot,
        didClaim,
      };
    },
    async completeReport(args) {
      const completedAt = now();

      await db.transaction(async (tx) => {
        await tx
          .update(roastReports)
          .set({
            completedAt,
            errorMessage: null,
            improvedCode: args.roast.improvedCode,
            model: args.model,
            provider: args.provider,
            providerPayload: cloneJsonValue(args.providerPayload),
            score: args.roast.score.toFixed(1),
            shortHeadline: args.roast.verdictQuote.slice(1, 140),
            status: "completed",
            summary: args.roast.summary,
            updatedAt: completedAt,
            verdict: args.roast.verdict,
          })
          .where(eq(roastReports.id, args.reportId));

        await tx
          .delete(roastFindings)
          .where(eq(roastFindings.reportId, args.reportId));
        await tx
          .delete(roastDiffLines)
          .where(eq(roastDiffLines.reportId, args.reportId));

        if (args.roast.findings.length > 0) {
          await tx.insert(roastFindings).values(
            args.roast.findings.map((finding, index) => ({
              category: finding.category,
              description: finding.description,
              orderIndex: index,
              reportId: args.reportId,
              severity: finding.severity,
              title: finding.title,
            })),
          );
        }

        if (args.roast.diffLines.length > 0) {
          await tx.insert(roastDiffLines).values(
            args.roast.diffLines.map((line, index) => ({
              content: line.content,
              lineType: line.lineType,
              newLineNumber: line.newLineNumber,
              oldLineNumber: line.oldLineNumber,
              orderIndex: index,
              reportId: args.reportId,
            })),
          );
        }
      });
    },
    async createPendingReport(input) {
      const createdAt = now();
      const routeId = makePublicId();

      await db.transaction(async (tx) => {
        const [submission] = await tx
          .insert(roastSubmissions)
          .values({
            charCount: input.sourceCode.length,
            createdAt,
            inputMethod: "paste",
            language: input.language as ProgrammingLanguage,
            lineCount: countLines(input.sourceCode),
            mode: input.mode as RoastMode,
            publicId: routeId,
            sourceCode: input.sourceCode,
            sourceHash: makeSourceHash(input.sourceCode),
            updatedAt: createdAt,
            visibility: "private",
          })
          .returning({ id: roastSubmissions.id });

        await tx.insert(roastReports).values({
          createdAt,
          model: null,
          provider: null,
          providerPayload: null,
          status: "pending",
          submissionId: submission.id,
          updatedAt: createdAt,
        });
      });

      return { routeId };
    },
    async failReport(args) {
      const failedAt = now();

      await db
        .update(roastReports)
        .set({
          errorMessage: args.errorMessage,
          model: args.model,
          provider: args.provider,
          providerPayload: cloneJsonValue(args.providerPayload),
          status: "failed",
          updatedAt: failedAt,
        })
        .where(eq(roastReports.id, args.reportId));
    },
    async getReportByRouteId(routeId) {
      const [record] = await db
        .select({
          report: roastReports,
          submission: roastSubmissions,
        })
        .from(roastReports)
        .innerJoin(
          roastSubmissions,
          eq(roastReports.submissionId, roastSubmissions.id),
        )
        .where(eq(roastSubmissions.publicId, routeId))
        .orderBy(desc(roastReports.createdAt))
        .limit(1);

      if (!record) {
        return null;
      }

      return {
        details: await getDatabaseReportDetails(db, record.report.id),
        report: record.report,
        submission: record.submission,
      } satisfies RoastReportSnapshot;
    },
  } satisfies RoastPersistence;
}

export function createRoastPersistence(options: RoastPersistenceOptions = {}) {
  return createMemoryRoastPersistence(options);
}

export type { RoastPersistence };
