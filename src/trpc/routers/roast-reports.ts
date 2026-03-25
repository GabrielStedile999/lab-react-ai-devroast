import { z } from "zod";

import {
  createDatabaseRoastPersistence,
  orchestrateRoastGeneration,
  type RoastGenerationInput,
  RoastGenerationOrchestrationError,
  resolveStoredVerdictQuote,
  roastGenerationInputSchema,
} from "@/features/roast/server";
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
  z.object({
    routeId: z.string(),
    status: z.literal("error"),
  }),
]);

const createRoastOutputSchema = z.object({
  routeId: z.string(),
});

function mapFindingTone(severity: "critical" | "good" | "warning") {
  if (severity === "good") {
    return "success" as const;
  }

  return severity;
}

async function persistClaimedRoast(
  claim: Awaited<
    ReturnType<
      ReturnType<
        typeof createDatabaseRoastPersistence
      >["claimPendingGeneration"]
    >
  >,
) {
  const persistence = createDatabaseRoastPersistence();

  try {
    const result = await orchestrateRoastGeneration({
      language: claim.submission.language,
      mode: claim.submission.mode,
      sourceCode: claim.submission.sourceCode,
    } satisfies RoastGenerationInput);

    await persistence.completeReport({
      model: result.model,
      provider: result.provider,
      providerPayload: result.providerPayload,
      reportId: claim.report.id,
      roast: result.roast,
    });
  } catch (error) {
    const fallbackFailure =
      error instanceof RoastGenerationOrchestrationError ? error : null;
    const errorMessage =
      fallbackFailure?.message ??
      (error instanceof Error ? error.message : "Roast generation failed.");

    await persistence.failReport({
      errorMessage,
      model: "mock-v1",
      provider: "mock",
      providerPayload: {
        fallbackError: fallbackFailure?.fallbackError.message ?? errorMessage,
        providerError: fallbackFailure?.providerError.message ?? null,
      },
      reportId: claim.report.id,
    });
  }
}

async function getRoastRouteState(routeId: string) {
  const persistence = createDatabaseRoastPersistence();
  const snapshot = await persistence.getReportByRouteId(routeId);

  if (!snapshot) {
    return null;
  }

  if (snapshot.report.status === "pending") {
    const claim = await persistence.claimPendingGeneration(routeId);

    if (claim.didClaim) {
      void persistClaimedRoast(claim);
    }

    return {
      pollAfterMs: 1000,
      routeId,
      status: "processing" as const,
    };
  }

  if (snapshot.report.status === "processing") {
    return {
      pollAfterMs: 1000,
      routeId,
      status: "processing" as const,
    };
  }

  if (snapshot.report.status === "failed") {
    return {
      routeId,
      status: "error" as const,
    };
  }

  const extension = getLanguageFileExtension(snapshot.submission.language);
  const codeFilename = `your_submission.${extension}`;
  const improvedCodeFilename = `improved_code.${extension}`;

  return {
    roast: roastResultSchema.parse({
      code: snapshot.submission.sourceCode,
      codeFilename,
      codeLanguage: resolveCodeLanguage(snapshot.submission.language),
      diffFilename: `${codeFilename} -> ${improvedCodeFilename}`,
      diffLines: snapshot.details.diffLines.map((line) => ({
        code: line.content,
        id: line.id,
        variant: line.lineType,
      })),
      id: routeId,
      issues: snapshot.details.findings.map((finding) => ({
        description: finding.description,
        id: finding.id,
        title: finding.title,
        tone: mapFindingTone(finding.severity),
      })),
      languageLabel: snapshot.submission.language,
      lineCount: snapshot.submission.lineCount,
      score: Number(snapshot.report.score ?? 0),
      verdict: snapshot.report.verdict ?? "needs_serious_help",
      verdictQuote: resolveStoredVerdictQuote(
        snapshot.report.shortHeadline,
        snapshot.report.summary,
      ),
    }),
    status: "completed" as const,
  };
}

export const roastReportsRouter = createTRPCRouter({
  createRoast: baseProcedure
    .input(roastGenerationInputSchema)
    .output(createRoastOutputSchema)
    .mutation(async ({ input }) => {
      const persistence = createDatabaseRoastPersistence();

      return persistence.createPendingReport(input);
    }),
  getByRouteId: baseProcedure
    .input(
      z.object({
        id: z.string().min(1),
      }),
    )
    .output(roastRouteStateSchema.nullable())
    .query(async ({ input }) => {
      return getRoastRouteState(input.id);
    }),
});
