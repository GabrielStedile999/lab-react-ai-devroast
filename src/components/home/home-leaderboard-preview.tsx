import { LeaderboardSection } from "@/components/leaderboard";
import { caller } from "@/trpc/server";

export async function HomeLeaderboardPreview() {
  const data = await caller.home.getLeaderboardPreview();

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
