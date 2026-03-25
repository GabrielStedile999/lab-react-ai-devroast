import type { inferRouterOutputs } from "@trpc/server";

import type { AppRouter } from "./routers/_app";

export type RouterOutputs = inferRouterOutputs<AppRouter>;

export type HomeMetricsData = RouterOutputs["home"]["getMetrics"];
export type HomeLeaderboardPreviewData =
  RouterOutputs["home"]["getLeaderboardPreview"];
export type LeaderboardPageData = RouterOutputs["leaderboard"]["getPageData"];
export type RoastReportRouteResult =
  RouterOutputs["roastReports"]["getByRouteId"];
export type RoastReportRouteState = NonNullable<RoastReportRouteResult>;
export type RoastReportCompletedData = Extract<
  RoastReportRouteState,
  { status: "completed" }
>["roast"];
