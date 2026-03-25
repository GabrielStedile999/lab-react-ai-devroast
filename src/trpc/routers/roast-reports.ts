import { createHash, randomUUID } from "node:crypto";

import { desc, eq } from "drizzle-orm";
import { z } from "zod";

import { invariantDb } from "@/db";
import {
  type ProgrammingLanguage,
  roastDiffLines,
  roastFindings,
  roastReports,
  roastSubmissions,
} from "@/db/schema";
import {
  type RoastGenerationInput,
  roastGenerationInputSchema,
} from "@/features/roast/server/contracts";
import { generateMockRoast } from "@/features/roast/server/mock-generator";
import {
  getLanguageFileExtension,
  resolveCodeLanguage,
} from "@/lib/code-language";

import { baseProcedure, createTRPCRouter } from "../init";

const roastIssueSchema = z.object({
  description: z.string(),
  id: z.string(),
  title: z.string(),
  tone: z.enum(["critical", "success", "warning"]),
});

const roastDiffLineSchema = z.object({
  code: z.string(),
  id: z.string(),
  variant: z.enum(["added", "context", "removed"]),
});

const roastResultSchema = z.object({
  code: z.string(),
  codeFilename: z.string(),
  codeLanguage: z.union([
    z.literal("javascript"),
    z.literal("typescript"),
    z.literal("python"),
    z.literal("sql"),
    z.literal("json"),
    z.literal("yaml"),
    z.literal("html"),
    z.literal("css"),
    z.literal("diff"),
    z.literal("java"),
    z.literal("go"),
    z.literal("rust"),
    z.literal("jsx"),
    z.literal("tsx"),
    z.literal("shellscript"),
  ]),
  diffFilename: z.string(),
  diffLines: z.array(roastDiffLineSchema),
  id: z.string(),
  issues: z.array(roastIssueSchema),
  languageLabel: z.string(),
  lineCount: z.number(),
  score: z.number(),
  verdict: z.string(),
  verdictQuote: z.string(),
});

const roastRouteStateSchema = z.discriminatedUnion("status", [
  z.object({
    roast: roastResultSchema,
    status: z.literal("completed"),
  }),
  z.object({
    pollAfterMs: z.number(),
    routeId: z.string(),
    status: z.literal("processing"),
  }),
]);

const createMockRoastInputSchema = roastGenerationInputSchema;

const createMockRoastOutputSchema = z.object({
  routeId: z.string(),
});

const PROCESSING_DELAY_MS = 1200;

function countLines(value: string) {
  return value.split("\n").length;
}

function makePublicId() {
  return createHash("sha256").update(randomUUID()).digest("hex").slice(0, 24);
}

function makeSourceHash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function mapFindingTone(severity: "critical" | "good" | "warning") {
  if (severity === "good") {
    return "success" as const;
  }

  return severity;
}

function normalizeVerdictQuote(value: string) {
  const trimmed = value.trim().replace(/^"+|"+$/g, "");

  return `"${trimmed}"`;
}

function resolveVerdictQuote(
  shortHeadline: string | null,
  summary: string | null,
) {
  if (shortHeadline) {
    return normalizeVerdictQuote(shortHeadline);
  }

  if (summary) {
    return normalizeVerdictQuote(summary);
  }

  return '"this code looks like it was written during a power outage... in 2005."';
}

async function getLatestReportRecordByRouteId(routeId: string) {
  const db = invariantDb();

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

  return record ?? null;
}

async function getCompletedDetails(reportId: string) {
  const db = invariantDb();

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

  return { diffLines, findings };
}

async function finalizeReportIfReady(routeId: string) {
  const db = invariantDb();
  const record = await getLatestReportRecordByRouteId(routeId);

  if (!record) {
    return null;
  }

  if (record.report.status === "completed") {
    return record;
  }

  const now = new Date();

  if (record.report.status === "pending") {
    await db
      .update(roastReports)
      .set({
        startedAt: now,
        status: "processing",
        updatedAt: now,
      })
      .where(eq(roastReports.id, record.report.id));

    return {
      ...record,
      report: {
        ...record.report,
        startedAt: now,
        status: "processing",
      },
    };
  }

  const processingStartedAt =
    record.report.startedAt ?? record.report.createdAt;
  const elapsedMs = now.getTime() - processingStartedAt.getTime();

  if (elapsedMs < PROCESSING_DELAY_MS) {
    return record;
  }

  const existingDetails = await getCompletedDetails(record.report.id);

  if (
    existingDetails.findings.length === 0 &&
    existingDetails.diffLines.length === 0
  ) {
    const mockRoast = generateMockRoast({
      language: record.submission.language,
      mode: record.submission.mode,
      sourceCode: record.submission.sourceCode,
    } satisfies RoastGenerationInput);

    await db.transaction(async (tx) => {
      await tx
        .update(roastReports)
        .set({
          completedAt: now,
          improvedCode: mockRoast.improvedCode,
          shortHeadline: mockRoast.verdictQuote.slice(1, 140),
          score: mockRoast.score.toFixed(1),
          status: "completed",
          summary: mockRoast.summary,
          updatedAt: now,
          verdict: mockRoast.verdict,
        })
        .where(eq(roastReports.id, record.report.id));

      if (mockRoast.findings.length > 0) {
        await tx.insert(roastFindings).values(
          mockRoast.findings.map((finding, index) => ({
            category: finding.category,
            description: finding.description,
            orderIndex: index,
            reportId: record.report.id,
            severity: finding.severity,
            title: finding.title,
          })),
        );
      }

      if (mockRoast.diffLines.length > 0) {
        await tx.insert(roastDiffLines).values(
          mockRoast.diffLines.map((line, index) => ({
            content: line.content,
            lineType: line.lineType,
            newLineNumber: line.newLineNumber,
            oldLineNumber: line.oldLineNumber,
            orderIndex: index,
            reportId: record.report.id,
          })),
        );
      }
    });
  }

  return getLatestReportRecordByRouteId(routeId);
}

async function mapCompletedRoast(routeId: string) {
  const record = await finalizeReportIfReady(routeId);

  if (!record) {
    return null;
  }

  if (record.report.status !== "completed") {
    return {
      pollAfterMs: 1000,
      routeId,
      status: "processing" as const,
    };
  }

  const extension = getLanguageFileExtension(record.submission.language);
  const codeFilename = `your_submission.${extension}`;
  const improvedCodeFilename = `improved_code.${extension}`;
  const details = await getCompletedDetails(record.report.id);

  return {
    roast: roastResultSchema.parse({
      code: record.submission.sourceCode,
      codeFilename,
      codeLanguage: resolveCodeLanguage(record.submission.language),
      diffFilename: `${codeFilename} -> ${improvedCodeFilename}`,
      diffLines: details.diffLines.map((line) => ({
        code: line.content,
        id: line.id,
        variant: line.lineType,
      })),
      id: routeId,
      issues: details.findings.map((finding) => ({
        description: finding.description,
        id: finding.id,
        title: finding.title,
        tone: mapFindingTone(finding.severity),
      })),
      languageLabel: record.submission.language,
      lineCount: record.submission.lineCount,
      score: Number(record.report.score ?? 0),
      verdict: record.report.verdict ?? "needs_serious_help",
      verdictQuote: resolveVerdictQuote(
        record.report.shortHeadline,
        record.report.summary,
      ),
    }),
    status: "completed" as const,
  };
}

export const roastReportsRouter = createTRPCRouter({
  createMockRoast: baseProcedure
    .input(createMockRoastInputSchema)
    .output(createMockRoastOutputSchema)
    .mutation(async ({ input }) => {
      const db = invariantDb();
      const routeId = makePublicId();

      const [submission] = await db
        .insert(roastSubmissions)
        .values({
          charCount: input.sourceCode.length,
          inputMethod: "paste",
          language: input.language as ProgrammingLanguage,
          lineCount: countLines(input.sourceCode),
          mode: input.mode,
          publicId: routeId,
          sourceCode: input.sourceCode,
          sourceHash: makeSourceHash(input.sourceCode),
          visibility: "private",
        })
        .returning({ id: roastSubmissions.id });

      await db.insert(roastReports).values({
        model: "mock-v1",
        provider: "mock",
        status: "pending",
        submissionId: submission.id,
      });

      return { routeId };
    }),
  getByRouteId: baseProcedure
    .input(
      z.object({
        id: z.string().min(1),
      }),
    )
    .output(roastRouteStateSchema.nullable())
    .query(async ({ input }) => {
      return mapCompletedRoast(input.id);
    }),
});
