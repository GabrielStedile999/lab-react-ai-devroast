import { cacheLife } from "next/cache";

import { caller } from "@/trpc/server";

import { LeaderboardPreview } from "./leaderboard-preview";

async function getHomeLeaderboardPreviewData() {
  "use cache";
  cacheLife("hours");

  return caller.home.getLeaderboardPreview();
}

export async function HomeLeaderboardPreview() {
  const data = await getHomeLeaderboardPreviewData();

  return <LeaderboardPreview data={data} expandableCode />;
}
