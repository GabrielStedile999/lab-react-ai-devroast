import { z } from "zod";

import { getLeaderboardStats } from "@/db/queries";
import { fallbackLeaderboardStats } from "@/lib/leaderboard-data";

import { baseProcedure, createTRPCRouter } from "../init";
import {
  getHomeLeaderboardPreviewData,
  leaderboardRowSchema,
} from "./leaderboard";

export const homeRouter = createTRPCRouter({
  getMetrics: baseProcedure
    .output(
      z.object({
        averageScore: z.number(),
        totalRoasts: z.number(),
      }),
    )
    .query(async () => {
      const stats = (await getLeaderboardStats()) ?? fallbackLeaderboardStats;

      return {
        averageScore: stats.averageScore,
        totalRoasts: stats.totalRoasts,
      };
    }),
  getLeaderboardPreview: baseProcedure
    .output(
      z.object({
        isFallback: z.boolean(),
        rows: z.array(leaderboardRowSchema),
        stats: z.object({
          averageScore: z.number(),
          totalRoasts: z.number(),
        }),
      }),
    )
    .query(async () => {
      return getHomeLeaderboardPreviewData();
    }),
});
