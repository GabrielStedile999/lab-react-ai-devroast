import { Suspense } from "react";

import { HydrateClient, prefetch, trpc } from "@/trpc/server";

import { LeaderboardPageContent } from "./leaderboard-page-content";
import { LeaderboardPageSkeleton } from "./leaderboard-page-skeleton";

export async function LeaderboardPage() {
  prefetch(trpc.leaderboard.getPageData.queryOptions());

  return (
    <HydrateClient>
      <Suspense fallback={<LeaderboardPageSkeleton />}>
        <LeaderboardPageContent />
      </Suspense>
    </HydrateClient>
  );
}
