import { z } from "zod";

import {
  type RoastDiffLine,
  type RoastGenerationOutput,
  resolveStoredVerdictQuote,
  roastFindingSchema,
  roastGenerationOutputSchema,
  roastVerdictSchema,
} from "@/features/roast/server/contracts";

const roastProviderResponseSchema = z
  .object({
    findings: z.array(roastFindingSchema),
    improvedCode: z.string().trim().min(1),
    score: z.number().finite().min(0).max(10),
    summary: z.string().trim().min(1),
    verdict: roastVerdictSchema,
    verdictQuote: z.string().trim().min(1),
  })
  .strict();

export type RoastProviderResponse = z.infer<typeof roastProviderResponseSchema>;

function buildDiffLines(sourceCode: string, improvedCode: string) {
  const sourceLines = sourceCode.split("\n");
  const improvedLines = improvedCode.split("\n");
  const lcsLengths = Array.from({ length: sourceLines.length + 1 }, () =>
    Array.from<number>({ length: improvedLines.length + 1 }).fill(0),
  );

  for (
    let sourceIndex = sourceLines.length - 1;
    sourceIndex >= 0;
    sourceIndex--
  ) {
    for (
      let improvedIndex = improvedLines.length - 1;
      improvedIndex >= 0;
      improvedIndex--
    ) {
      if (sourceLines[sourceIndex] === improvedLines[improvedIndex]) {
        lcsLengths[sourceIndex][improvedIndex] =
          lcsLengths[sourceIndex + 1][improvedIndex + 1] + 1;
        continue;
      }

      lcsLengths[sourceIndex][improvedIndex] = Math.max(
        lcsLengths[sourceIndex + 1][improvedIndex],
        lcsLengths[sourceIndex][improvedIndex + 1],
      );
    }
  }

  const diffLines: RoastDiffLine[] = [];
  let sourceIndex = 0;
  let improvedIndex = 0;

  while (
    sourceIndex < sourceLines.length &&
    improvedIndex < improvedLines.length
  ) {
    if (sourceLines[sourceIndex] === improvedLines[improvedIndex]) {
      diffLines.push({
        content: sourceLines[sourceIndex],
        lineType: "context",
        newLineNumber: improvedIndex + 1,
        oldLineNumber: sourceIndex + 1,
      });
      sourceIndex += 1;
      improvedIndex += 1;
      continue;
    }

    if (
      lcsLengths[sourceIndex + 1][improvedIndex] >=
      lcsLengths[sourceIndex][improvedIndex + 1]
    ) {
      diffLines.push({
        content: sourceLines[sourceIndex],
        lineType: "removed",
        newLineNumber: null,
        oldLineNumber: sourceIndex + 1,
      });
      sourceIndex += 1;
      continue;
    }

    diffLines.push({
      content: improvedLines[improvedIndex],
      lineType: "added",
      newLineNumber: improvedIndex + 1,
      oldLineNumber: null,
    });
    improvedIndex += 1;
  }

  while (sourceIndex < sourceLines.length) {
    diffLines.push({
      content: sourceLines[sourceIndex],
      lineType: "removed",
      newLineNumber: null,
      oldLineNumber: sourceIndex + 1,
    });
    sourceIndex += 1;
  }

  while (improvedIndex < improvedLines.length) {
    diffLines.push({
      content: improvedLines[improvedIndex],
      lineType: "added",
      newLineNumber: improvedIndex + 1,
      oldLineNumber: null,
    });
    improvedIndex += 1;
  }

  return diffLines;
}

export function normalizeProviderRoast({
  providerOutput,
  sourceCode,
}: {
  providerOutput: unknown;
  sourceCode: string;
}): RoastGenerationOutput {
  const parsedProviderOutput =
    roastProviderResponseSchema.parse(providerOutput);

  return roastGenerationOutputSchema.parse({
    diffLines: buildDiffLines(sourceCode, parsedProviderOutput.improvedCode),
    findings: parsedProviderOutput.findings,
    improvedCode: parsedProviderOutput.improvedCode,
    score: parsedProviderOutput.score,
    summary: parsedProviderOutput.summary,
    verdict: parsedProviderOutput.verdict,
    verdictQuote: resolveStoredVerdictQuote(
      parsedProviderOutput.verdictQuote,
      parsedProviderOutput.summary,
    ),
  });
}
