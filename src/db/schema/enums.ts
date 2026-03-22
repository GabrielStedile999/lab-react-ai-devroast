import { pgEnum } from "drizzle-orm/pg-core";

export const programmingLanguageEnum = pgEnum("programming_language", [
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

export const roastModeEnum = pgEnum("roast_mode", ["honest", "full_roast"]);

export const submissionInputMethodEnum = pgEnum("submission_input_method", [
  "paste",
  "typed",
  "imported",
]);

export const roastVisibilityEnum = pgEnum("roast_visibility", [
  "private",
  "public",
  "unlisted",
]);

export const roastReportStatusEnum = pgEnum("roast_report_status", [
  "pending",
  "processing",
  "completed",
  "failed",
]);

export const roastVerdictEnum = pgEnum("roast_verdict", [
  "needs_serious_help",
  "rough",
  "salvageable",
  "solid",
  "surprisingly_clean",
]);

export const findingSeverityEnum = pgEnum("finding_severity", [
  "critical",
  "warning",
  "good",
]);

export const findingCategoryEnum = pgEnum("finding_category", [
  "correctness",
  "security",
  "performance",
  "readability",
  "maintainability",
  "style",
  "architecture",
  "testing",
  "praise",
  "other",
]);

export const diffLineTypeEnum = pgEnum("diff_line_type", [
  "context",
  "added",
  "removed",
]);

export const llmProviderEnum = pgEnum("llm_provider", [
  "openai",
  "anthropic",
  "google",
  "groq",
  "mock",
]);

export type ProgrammingLanguage =
  (typeof programmingLanguageEnum.enumValues)[number];
export type RoastMode = (typeof roastModeEnum.enumValues)[number];
export type SubmissionInputMethod =
  (typeof submissionInputMethodEnum.enumValues)[number];
export type RoastVisibility = (typeof roastVisibilityEnum.enumValues)[number];
export type RoastReportStatus =
  (typeof roastReportStatusEnum.enumValues)[number];
export type RoastVerdict = (typeof roastVerdictEnum.enumValues)[number];
export type FindingSeverity = (typeof findingSeverityEnum.enumValues)[number];
export type FindingCategory = (typeof findingCategoryEnum.enumValues)[number];
export type DiffLineType = (typeof diffLineTypeEnum.enumValues)[number];
export type LlmProvider = (typeof llmProviderEnum.enumValues)[number];
