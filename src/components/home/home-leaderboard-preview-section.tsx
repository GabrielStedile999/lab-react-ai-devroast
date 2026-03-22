import { Suspense } from "react";

import { HomeLeaderboardPreview } from "./home-leaderboard-preview";
import { HomeLeaderboardPreviewSkeleton } from "./home-leaderboard-preview-skeleton";

export function HomeLeaderboardPreviewSection() {
  return (
    <Suspense fallback={<HomeLeaderboardPreviewSkeleton />}>
      <HomeLeaderboardPreview />
    </Suspense>
  );
}
