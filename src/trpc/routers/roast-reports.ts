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

const createMockRoastInputSchema = z.object({
  language: z.enum([
    "javascript",
    "typescript",
    "tsx",
    "jsx",
    "python",
    "java",
    "go",
    "rust",
    "sql",
    "json",
    "yaml",
    "bash",
    "html",
    "css",
    "diff",
    "plaintext",
  ]),
  mode: z.enum(["honest", "full_roast"]),
  sourceCode: z.string().trim().min(1).max(5000),
});

const createMockRoastOutputSchema = z.object({
  routeId: z.string(),
});

type MockFinding = {
  category:
    | "architecture"
    | "maintainability"
    | "performance"
    | "praise"
    | "readability"
    | "style";
  description: string;
  severity: "critical" | "good" | "warning";
  title: string;
};

type MockDiffLine = {
  content: string;
  lineType: "added" | "context" | "removed";
  newLineNumber: number | null;
  oldLineNumber: number | null;
};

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

function buildImprovedCode(sourceCode: string) {
  const constified = sourceCode.replaceAll(/\bvar\b/g, "const");

  if (constified !== sourceCode) {
    return constified;
  }

  return sourceCode
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n");
}

function buildMockFindings(sourceCode: string, mode: "honest" | "full_roast") {
  const findings: MockFinding[] = [];

  if (/\bvar\b/.test(sourceCode)) {
    findings.push({
      category: "style",
      description:
        "`var` drags function scope and hoisting baggage into code that would be clearer with `const` or `let`.",
      severity: "critical",
      title: "legacy variable declarations",
    });
  }

  if (/console\.log|print\(/.test(sourceCode)) {
    findings.push({
      category: "readability",
      description:
        "Debug output is still mixed into the submitted snippet, which usually means unfinished intent or noisy runtime behavior.",
      severity: "warning",
      title: "debug traces left in the code",
    });
  }

  findings.push({
    category: "praise",
    description:
      mode === "full_roast"
        ? "At least the snippet is small enough to roast quickly. Concision is doing real damage control here."
        : "The snippet stays focused on one job, which makes it easy to evaluate and easier to improve.",
    severity: "good",
    title: "small surface area",
  });

  if (findings.length === 1) {
    findings.unshift({
      category: "maintainability",
      description:
        "The snippet works as a demo, but it still reads like a first pass rather than code prepared for repeated use.",
      severity: "warning",
      title: "prototype-level structure",
    });
  }

  return findings.slice(0, 4);
}

function buildMockDiffLines(sourceCode: string, improvedCode: string) {
  const sourceLines = sourceCode.split("\n");
  const improvedLines = improvedCode.split("\n");
  const lines: MockDiffLine[] = [];

  if (sourceLines[0]) {
    lines.push({
      content: sourceLines[0],
      lineType: "context",
      newLineNumber: 1,
      oldLineNumber: 1,
    });
  }

  sourceLines.slice(1).forEach((line, index) => {
    lines.push({
      content: line,
      lineType: "removed",
      newLineNumber: null,
      oldLineNumber: index + 2,
    });
  });

  improvedLines.slice(1).forEach((line, index) => {
    lines.push({
      content: line,
      lineType: "added",
      newLineNumber: index + 2,
      oldLineNumber: null,
    });
  });

  return lines;
}

function calculateMockScore(sourceCode: string) {
  let score = 5.8;

  if (/\bvar\b/.test(sourceCode)) score -= 1.2;
  if (/eval\(|exec\(|document\.write/.test(sourceCode)) score -= 2.4;
  if (/==[^=]/.test(sourceCode)) score -= 0.8;
  if (sourceCode.length < 120) score -= 0.4;

  return Math.max(1, Math.min(9.8, Number(score.toFixed(1))));
}

function resolveVerdict(score: number) {
  if (score <= 3) return "needs_serious_help" as const;
  if (score <= 4.5) return "rough" as const;
  if (score <= 6.5) return "salvageable" as const;
  if (score <= 8.5) return "solid" as const;
  return "surprisingly_clean" as const;
}

function buildVerdictQuote(score: number, mode: "honest" | "full_roast") {
  if (mode === "full_roast") {
    if (score <= 3) {
      return '"this code walks into production like it owns the outage report."';
    }

    return '"there is a decent idea in here, buried under some extremely confident choices."';
  }

  if (score <= 3) {
    return '"the result works, but the implementation is carrying avoidable risk and noise."';
  }

  return '"this is fixable with a tighter pass on clarity, modern syntax, and consistency."';
}

function buildSummary(score: number, mode: "honest" | "full_roast") {
  if (mode === "full_roast") {
    return score <= 3
      ? "The snippet gets the job done with the emotional stability of a live grenade. It needs safer defaults, cleaner structure, and fewer trust falls with runtime behavior."
      : "The core idea survives, but the implementation still invites cleanup around readability, maintainability, and modern syntax choices.";
  }

  return score <= 3
    ? "The snippet has a workable core, but it needs safer and clearer implementation choices before it is ready for repeated use."
    : "The snippet is serviceable, but a refactor toward clearer structure and modern language features would improve it quickly.";
}

function buildMockRoast(input: z.infer<typeof createMockRoastInputSchema>) {
  const improvedCode = buildImprovedCode(input.sourceCode);
  const score = calculateMockScore(input.sourceCode);
  const verdict = resolveVerdict(score);

  return {
    diffLines: buildMockDiffLines(input.sourceCode, improvedCode),
    findings: buildMockFindings(input.sourceCode, input.mode),
    improvedCode,
    score,
    summary: buildSummary(score, input.mode),
    verdict,
    verdictQuote: buildVerdictQuote(score, input.mode),
  };
}

function mapFindingTone(severity: "critical" | "good" | "warning") {
  if (severity === "good") {
    return "success" as const;
  }

  return severity;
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
    const mockRoast = buildMockRoast({
      language: record.submission.language,
      mode: record.submission.mode,
      sourceCode: record.submission.sourceCode,
    });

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
      verdictQuote:
        record.report.summary ??
        record.report.shortHeadline ??
        '"this code looks like it was written during a power outage... in 2005."',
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
