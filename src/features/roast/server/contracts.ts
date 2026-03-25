import { z } from "zod";

export const roastGenerationLanguageSchema = z.enum([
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
]);

export const roastGenerationModeSchema = z.enum(["honest", "full_roast"]);

export const roastGenerationInputSchema = z.object({
  language: roastGenerationLanguageSchema,
  mode: roastGenerationModeSchema,
  sourceCode: z.string().trim().min(1).max(5000),
});

export const roastFindingCategorySchema = z.enum([
  "architecture",
  "maintainability",
  "performance",
  "praise",
  "readability",
  "style",
]);

export const roastFindingSeveritySchema = z.enum([
  "critical",
  "good",
  "warning",
]);

export const roastFindingSchema = z.object({
  category: roastFindingCategorySchema,
  description: z.string(),
  severity: roastFindingSeveritySchema,
  title: z.string(),
});

export const roastDiffLineTypeSchema = z.enum(["added", "context", "removed"]);

export const roastDiffLineSchema = z.object({
  content: z.string(),
  lineType: roastDiffLineTypeSchema,
  newLineNumber: z.number().int().positive().nullable(),
  oldLineNumber: z.number().int().positive().nullable(),
});

export const roastVerdictSchema = z.enum([
  "needs_serious_help",
  "rough",
  "salvageable",
  "solid",
  "surprisingly_clean",
]);

export const roastGenerationOutputSchema = z.object({
  diffLines: z.array(roastDiffLineSchema),
  findings: z.array(roastFindingSchema),
  improvedCode: z.string(),
  score: z.number(),
  summary: z.string(),
  verdict: roastVerdictSchema,
  verdictQuote: z.string(),
});

export type RoastGenerationInput = z.infer<typeof roastGenerationInputSchema>;
export type RoastGenerationOutput = z.infer<typeof roastGenerationOutputSchema>;
export type RoastFinding = z.infer<typeof roastFindingSchema>;
export type RoastDiffLine = z.infer<typeof roastDiffLineSchema>;

function normalizeVerdictQuote(value: string) {
  const trimmed = value.trim().replace(/^"+|"+$/g, "");

  return `"${trimmed}"`;
}

export function resolveStoredVerdictQuote(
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
