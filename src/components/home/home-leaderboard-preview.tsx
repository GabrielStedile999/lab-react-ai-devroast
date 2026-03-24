import { cacheLife } from "next/cache";

import { LeaderboardSection } from "@/components/leaderboard";
import { caller } from "@/trpc/server";

async function getHomeLeaderboardPreviewData() {
  "use cache";
  cacheLife("hours");

  return caller.home.getLeaderboardPreview();
}

export async function HomeLeaderboardPreview() {
  const data = await getHomeLeaderboardPreviewData();

  return (
    <LeaderboardSection
      averageScore={data.stats.averageScore}
      expandableCode
      isFallback={data.isFallback}
      rows={data.rows}
      totalRoasts={data.stats.totalRoasts}
    />
  );
}
