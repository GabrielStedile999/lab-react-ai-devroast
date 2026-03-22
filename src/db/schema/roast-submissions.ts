import {
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

import {
  programmingLanguageEnum,
  roastModeEnum,
  roastVisibilityEnum,
  submissionInputMethodEnum,
} from "./enums";

export const roastSubmissions = pgTable("roast_submissions", {
  id: uuid().defaultRandom().primaryKey(),
  publicId: varchar({ length: 32 }).notNull().unique(),
  sourceCode: text().notNull(),
  language: programmingLanguageEnum().notNull(),
  mode: roastModeEnum().notNull(),
  inputMethod: submissionInputMethodEnum().notNull().default("paste"),
  lineCount: integer().notNull(),
  charCount: integer().notNull(),
  sourceHash: varchar({ length: 64 }).notNull(),
  visibility: roastVisibilityEnum().notNull().default("private"),
  authorName: varchar({ length: 80 }),
  sessionId: varchar({ length: 64 }),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export type RoastSubmission = typeof roastSubmissions.$inferSelect;
export type NewRoastSubmission = typeof roastSubmissions.$inferInsert;
