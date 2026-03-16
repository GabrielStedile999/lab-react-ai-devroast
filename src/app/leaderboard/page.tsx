import type { Metadata } from "next";

import { LeaderboardPreview } from "@/components/home";

export const metadata: Metadata = {
  title: "Leaderboard | devroast",
  description: "Static leaderboard preview for devroast.",
};

export default function LeaderboardPage() {
  return (
    <main className="min-h-[calc(100vh-56px)] bg-[#0A0A0A] text-[#FAFAFA]">
      <div className="mx-auto flex w-full max-w-[960px] flex-col gap-12 px-4 py-16 sm:px-6">
        <div className="flex flex-col gap-3">
          <h1 className="text-3xl font-bold text-[#FAFAFA] [font-family:var(--font-jetbrains-mono)] sm:text-4xl">
            worst code. ranked publicly.
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-[#6B7280] [font-family:var(--font-ibm-plex-mono)]">
            Static leaderboard preview for now. Later this page can consume the
            API and paginate real roast results.
          </p>
        </div>

        <LeaderboardPreview full />
      </div>
    </main>
  );
}
