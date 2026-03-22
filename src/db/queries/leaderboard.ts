import { and, asc, eq, isNotNull, sql } from "drizzle-orm";

import { db } from "@/db/client";
import { roastReports, roastSubmissions } from "@/db/schema";

export interface LeaderboardRow {
  href: string;
  id: string;
  language: string;
  previewLines: string[];
  rank: number;
  rankTone?: "accent" | "muted";
  score: number;
  sourceCode: string;
}

export interface LeaderboardStats {
  averageScore: number;
  totalRoasts: number;
}

function buildPreviewLines(sourceCode: string) {
  return sourceCode
    .split("\n")
    .map((line) => line.trimEnd())
    .filter((line) => line.trim().length > 0)
    .slice(0, 3);
}

export async function getLeaderboard(limit = 5): Promise<LeaderboardRow[]> {
  if (!db) {
    return [];
  }

  const rows = await db
    .select({
      shareSlug: roastReports.shareSlug,
      sourceCode: roastSubmissions.sourceCode,
      language: roastSubmissions.language,
      score: roastReports.score,
    })
    .from(roastReports)
    .innerJoin(
      roastSubmissions,
      eq(roastReports.submissionId, roastSubmissions.id),
    )
    .where(
      and(
        eq(roastReports.status, "completed"),
        eq(roastSubmissions.visibility, "public"),
        isNotNull(roastReports.score),
        isNotNull(roastReports.shareSlug),
      ),
    )
    .orderBy(
      asc(roastReports.score),
      asc(
        sql`coalesce(${roastReports.publishedAt}, ${roastReports.createdAt})`,
      ),
    )
    .limit(limit);

  return rows.map((row, index) => ({
    href: "/leaderboard",
    id: row.shareSlug ?? `leaderboard-${index + 1}`,
    language: row.language,
    previewLines: buildPreviewLines(row.sourceCode),
    rank: index + 1,
    rankTone: index === 0 ? "accent" : "muted",
    score: Number(row.score),
    sourceCode: row.sourceCode,
  }));
}

export async function getLeaderboardStats(): Promise<LeaderboardStats | null> {
  if (!db) {
    return null;
  }

  const [stats] = await db
    .select({
      averageScore: sql<number>`coalesce(avg(${roastReports.score}), 0)`,
      totalRoasts: sql<number>`count(*)`,
    })
    .from(roastReports)
    .innerJoin(
      roastSubmissions,
      eq(roastReports.submissionId, roastSubmissions.id),
    )
    .where(
      and(
        eq(roastReports.status, "completed"),
        isNotNull(roastReports.score),
        eq(roastSubmissions.visibility, "public"),
      ),
    );

  if (!stats) {
    return null;
  }

  return {
    averageScore: Number(stats.averageScore),
    totalRoasts: Number(stats.totalRoasts),
  };
}
