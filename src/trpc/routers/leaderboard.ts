import { z } from "zod";

import { getLeaderboard, getLeaderboardStats } from "@/db/queries";
import {
  fallbackLeaderboardStats,
  leaderboardEntries,
} from "@/lib/leaderboard-data";

import { baseProcedure, createTRPCRouter } from "../init";

export const leaderboardRowSchema = z.object({
  href: z.string(),
  id: z.string(),
  language: z.string(),
  previewLines: z.array(z.string()),
  rank: z.number(),
  rankTone: z.enum(["accent", "muted"]).optional(),
  score: z.number(),
  sourceCode: z.string(),
});

const leaderboardDataSchema = z.object({
  isFallback: z.boolean(),
  rows: z.array(leaderboardRowSchema),
  stats: z.object({
    averageScore: z.number(),
    totalRoasts: z.number(),
  }),
});

function normalizeRows(
  rows: Array<{
    href: string;
    id?: string;
    language: string;
    previewLines: string[];
    rank: number;
    rankTone?: "accent" | "muted";
    score: number;
    sourceCode: string;
  }>,
  fallbackPrefix: string,
) {
  return rows.map((row, index) => ({
    ...row,
    id: row.id ?? `${fallbackPrefix}-${index + 1}`,
  }));
}

async function resolveLeaderboardData(limit: number, fallbackPrefix: string) {
  const [databaseRows, databaseStats] = await Promise.all([
    getLeaderboard(limit),
    getLeaderboardStats(),
  ]);

  const rows = normalizeRows(
    databaseRows.length > 0 ? databaseRows : leaderboardEntries.slice(0, limit),
    fallbackPrefix,
  );

  return {
    isFallback: databaseRows.length === 0,
    rows,
    stats: databaseStats ?? fallbackLeaderboardStats,
  };
}

export const leaderboardRouter = createTRPCRouter({
  getPageData: baseProcedure.output(leaderboardDataSchema).query(async () => {
    return resolveLeaderboardData(20, "leaderboard-page");
  }),
});

export async function getHomeLeaderboardPreviewData() {
  return resolveLeaderboardData(3, "home-leaderboard");
}
