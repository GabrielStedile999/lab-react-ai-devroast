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
  const diffLines: RoastDiffLine[] = [];

  let sharedPrefixLength = 0;

  while (
    sharedPrefixLength < sourceLines.length &&
    sharedPrefixLength < improvedLines.length &&
    sourceLines[sharedPrefixLength] === improvedLines[sharedPrefixLength]
  ) {
    diffLines.push({
      content: sourceLines[sharedPrefixLength],
      lineType: "context",
      newLineNumber: sharedPrefixLength + 1,
      oldLineNumber: sharedPrefixLength + 1,
    });

    sharedPrefixLength += 1;
  }

  sourceLines.slice(sharedPrefixLength).forEach((line, index) => {
    diffLines.push({
      content: line,
      lineType: "removed",
      newLineNumber: null,
      oldLineNumber: sharedPrefixLength + index + 1,
    });
  });

  improvedLines.slice(sharedPrefixLength).forEach((line, index) => {
    diffLines.push({
      content: line,
      lineType: "added",
      newLineNumber: sharedPrefixLength + index + 1,
      oldLineNumber: null,
    });
  });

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
