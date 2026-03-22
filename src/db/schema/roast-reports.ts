import {
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

import {
  llmProviderEnum,
  roastReportStatusEnum,
  roastVerdictEnum,
} from "./enums";
import { roastSubmissions } from "./roast-submissions";

export const roastReports = pgTable("roast_reports", {
  id: uuid().defaultRandom().primaryKey(),
  submissionId: uuid()
    .notNull()
    .references(() => roastSubmissions.id, { onDelete: "cascade" }),
  status: roastReportStatusEnum().notNull().default("pending"),
  score: numeric({ precision: 3, scale: 1 }),
  verdict: roastVerdictEnum(),
  summary: text(),
  shortHeadline: varchar({ length: 160 }),
  improvedCode: text(),
  shareSlug: varchar({ length: 80 }).unique(),
  provider: llmProviderEnum(),
  model: varchar({ length: 80 }),
  providerPayload: jsonb(),
  errorMessage: text(),
  startedAt: timestamp({ withTimezone: true }),
  completedAt: timestamp({ withTimezone: true }),
  publishedAt: timestamp({ withTimezone: true }),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export type RoastReport = typeof roastReports.$inferSelect;
export type NewRoastReport = typeof roastReports.$inferInsert;
