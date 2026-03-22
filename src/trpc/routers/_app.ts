import { createTRPCRouter } from "../init";
import { homeRouter } from "./home";
import { leaderboardRouter } from "./leaderboard";
import { roastReportsRouter } from "./roast-reports";

export const appRouter = createTRPCRouter({
  home: homeRouter,
  leaderboard: leaderboardRouter,
  roastReports: roastReportsRouter,
});

export type AppRouter = typeof appRouter;
