import {
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

import { diffLineTypeEnum } from "./enums";
import { roastReports } from "./roast-reports";

export const roastDiffLines = pgTable(
  "roast_diff_lines",
  {
    id: uuid().defaultRandom().primaryKey(),
    reportId: uuid()
      .notNull()
      .references(() => roastReports.id, { onDelete: "cascade" }),
    lineType: diffLineTypeEnum().notNull(),
    oldLineNumber: integer(),
    newLineNumber: integer(),
    content: text().notNull(),
    orderIndex: integer().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [unique().on(table.reportId, table.orderIndex)],
);

export type RoastDiffLine = typeof roastDiffLines.$inferSelect;
export type NewRoastDiffLine = typeof roastDiffLines.$inferInsert;
