import {
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

import { findingCategoryEnum, findingSeverityEnum } from "./enums";
import { roastReports } from "./roast-reports";

export const roastFindings = pgTable(
  "roast_findings",
  {
    id: uuid().defaultRandom().primaryKey(),
    reportId: uuid()
      .notNull()
      .references(() => roastReports.id, { onDelete: "cascade" }),
    severity: findingSeverityEnum().notNull(),
    category: findingCategoryEnum().notNull(),
    title: varchar({ length: 160 }).notNull(),
    description: text().notNull(),
    orderIndex: integer().notNull(),
    startLine: integer(),
    endLine: integer(),
    startColumn: integer(),
    endColumn: integer(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [unique().on(table.reportId, table.orderIndex)],
);

export type RoastFinding = typeof roastFindings.$inferSelect;
export type NewRoastFinding = typeof roastFindings.$inferInsert;
