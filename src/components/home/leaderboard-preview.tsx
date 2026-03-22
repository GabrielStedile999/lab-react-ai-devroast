import { LeaderboardSection } from "@/components/leaderboard";
import { caller } from "@/trpc/server";

interface LeaderboardPreviewProps {
  full?: boolean;
}

export async function LeaderboardPreview({
  full = false,
}: LeaderboardPreviewProps) {
  const data = full
    ? await caller.leaderboard.getPageData()
    : await caller.home.getLeaderboardPreview();

  return (
    <LeaderboardSection
      averageScore={data.stats.averageScore}
      full={full}
      isFallback={data.isFallback}
      rows={data.rows}
      totalRoasts={data.stats.totalRoasts}
    />
  );
}
