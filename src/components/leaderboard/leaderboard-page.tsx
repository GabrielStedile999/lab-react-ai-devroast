import { Suspense } from "react";

import { LeaderboardPageContent } from "./leaderboard-page-content";
import { LeaderboardPageSkeleton } from "./leaderboard-page-skeleton";

export async function LeaderboardPage() {
  return (
    <Suspense fallback={<LeaderboardPageSkeleton />}>
      <LeaderboardPageContent />
    </Suspense>
  );
}
