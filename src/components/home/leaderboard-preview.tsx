import { LeaderboardSection } from "@/components/leaderboard";
import { caller } from "@/trpc/server";

type LeaderboardPreviewData =
  | Awaited<ReturnType<typeof caller.home.getLeaderboardPreview>>
  | Awaited<ReturnType<typeof caller.leaderboard.getPageData>>;

interface LeaderboardPreviewProps {
  data?: LeaderboardPreviewData;
  expandableCode?: boolean;
  full?: boolean;
}

export async function LeaderboardPreview({
  data: initialData,
  expandableCode = false,
  full = false,
}: LeaderboardPreviewProps) {
  const data =
    initialData ??
    (full
      ? await caller.leaderboard.getPageData()
      : await caller.home.getLeaderboardPreview());

  return (
    <LeaderboardSection
      averageScore={data.stats.averageScore}
      expandableCode={expandableCode}
      full={full}
      isFallback={data.isFallback}
      rows={data.rows}
      totalRoasts={data.stats.totalRoasts}
    />
  );
}
