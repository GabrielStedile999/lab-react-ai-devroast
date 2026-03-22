import { and, desc, eq } from "drizzle-orm";

import { db } from "@/db/client";
import {
  roastDiffLines,
  roastFindings,
  roastReports,
  roastSubmissions,
} from "@/db/schema";

export interface RoastReportDetails {
  diffLines: (typeof roastDiffLines.$inferSelect)[];
  findings: (typeof roastFindings.$inferSelect)[];
  report: typeof roastReports.$inferSelect;
  submission: typeof roastSubmissions.$inferSelect;
}

export async function getRoastReportByShareSlug(shareSlug: string) {
  if (!db) {
    return null;
  }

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
    .where(eq(roastReports.shareSlug, shareSlug))
    .limit(1);

  if (!record) {
    return null;
  }

  const [findings, diffLines] = await Promise.all([
    db
      .select()
      .from(roastFindings)
      .where(eq(roastFindings.reportId, record.report.id))
      .orderBy(roastFindings.orderIndex),
    db
      .select()
      .from(roastDiffLines)
      .where(eq(roastDiffLines.reportId, record.report.id))
      .orderBy(roastDiffLines.orderIndex),
  ]);

  return {
    report: record.report,
    submission: record.submission,
    findings,
    diffLines,
  } satisfies RoastReportDetails;
}

export async function getLatestCompletedReportBySubmissionPublicId(
  publicId: string,
) {
  if (!db) {
    return null;
  }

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
    .where(
      and(
        eq(roastSubmissions.publicId, publicId),
        eq(roastReports.status, "completed"),
      ),
    )
    .orderBy(desc(roastReports.completedAt), desc(roastReports.createdAt))
    .limit(1);

  if (!record) {
    return null;
  }

  const [findings, diffLines] = await Promise.all([
    db
      .select()
      .from(roastFindings)
      .where(eq(roastFindings.reportId, record.report.id))
      .orderBy(roastFindings.orderIndex),
    db
      .select()
      .from(roastDiffLines)
      .where(eq(roastDiffLines.reportId, record.report.id))
      .orderBy(roastDiffLines.orderIndex),
  ]);

  return {
    report: record.report,
    submission: record.submission,
    findings,
    diffLines,
  } satisfies RoastReportDetails;
}
