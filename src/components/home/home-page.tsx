import { Suspense } from "react";

import { HydrateClient, prefetch, trpc } from "@/trpc/server";

import { HeroCodeInput } from "./hero-code-input";
import { HomeLeaderboardPreviewSection } from "./home-leaderboard-preview-section";
import { HomeMetrics } from "./home-metrics";
import { HomeMetricsSkeleton } from "./home-metrics-skeleton";

export async function HomePage() {
  prefetch(trpc.home.getMetrics.queryOptions());

  return (
    <main className="min-h-[calc(100vh-56px)] bg-[#0A0A0A] text-[#FAFAFA]">
      <div className="mx-auto flex w-full max-w-[960px] flex-col gap-20 pb-16">
        <HydrateClient>
          <HeroCodeInput>
            <Suspense fallback={<HomeMetricsSkeleton />}>
              <HomeMetrics />
            </Suspense>
          </HeroCodeInput>
          <HomeLeaderboardPreviewSection />
        </HydrateClient>
      </div>
    </main>
  );
}
