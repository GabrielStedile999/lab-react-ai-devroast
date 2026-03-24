import { cacheLife } from "next/cache";
import { Suspense } from "react";

import { TerminalHeader } from "@/components/ui";
import { caller } from "@/trpc/server";

import { getHighlightedSnippet } from "./get-highlighted-snippet";
import { LeaderboardCachedCodeBlock } from "./leaderboard-cached-code-block";
import { LeaderboardSection } from "./leaderboard-section";

async function getLeaderboardPageData() {
  "use cache";
  cacheLife("hours");

  return caller.leaderboard.getPageData();
}

export async function LeaderboardPageContent() {
  const data = await getLeaderboardPageData();
  const highlightedSnippet = getHighlightedSnippet(data.rows);

  if (!highlightedSnippet) {
    return (
      <main className="min-h-[calc(100vh-56px)] bg-[#0A0A0A] text-[#FAFAFA]">
        <div className="mx-auto flex w-full max-w-[960px] flex-col gap-12 px-4 py-16 sm:px-6">
          <div className="flex flex-col gap-3">
            <h1 className="text-3xl font-bold text-[#FAFAFA] [font-family:var(--font-jetbrains-mono)] sm:text-4xl">
              worst code. ranked publicly.
            </h1>
            <p className="max-w-2xl text-sm leading-6 text-[#6B7280] [font-family:var(--font-ibm-plex-mono)]">
              No public leaderboard entries yet.
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-56px)] bg-[#0A0A0A] text-[#FAFAFA]">
      <div className="mx-auto flex w-full max-w-[960px] flex-col gap-12 px-4 py-16 sm:px-6">
        <div className="flex flex-col gap-3">
          <h1 className="text-3xl font-bold text-[#FAFAFA] [font-family:var(--font-jetbrains-mono)] sm:text-4xl">
            worst code. ranked publicly.
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-[#6B7280] [font-family:var(--font-ibm-plex-mono)]">
            Worst code, ranked publicly. When Postgres is seeded this page reads
            real roast reports; otherwise it falls back to the current mock set.
          </p>
        </div>

        <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_220px] lg:items-start">
          <div className="overflow-hidden border border-[#2A2A2A] bg-[#050505]">
            <TerminalHeader caption={`${highlightedSnippet.language}.txt`} />
            <Suspense fallback={null}>
              <LeaderboardCachedCodeBlock
                code={highlightedSnippet.sourceCode}
                language={highlightedSnippet.language}
              />
            </Suspense>
          </div>

          <div className="flex flex-col gap-3 border border-[#2A2A2A] bg-[#050505] px-5 py-6">
            <p className="text-xs text-[#4B5563] [font-family:var(--font-jetbrains-mono)]">
              spotlight snippet
            </p>
            <p className="text-lg text-[#FAFAFA] [font-family:var(--font-jetbrains-mono)]">
              rank #{highlightedSnippet.rank}
            </p>
            <p className="text-sm text-[#6B7280] [font-family:var(--font-ibm-plex-mono)]">
              Current lowest score on the board:{" "}
              {highlightedSnippet.score.toFixed(1)}/10.
            </p>
            <p className="text-xs text-[#4B5563] [font-family:var(--font-ibm-plex-mono)]">
              Average shame: {data.stats.averageScore.toFixed(1)}/10
            </p>
          </div>
        </section>

        <LeaderboardSection
          averageScore={data.stats.averageScore}
          expandableCode
          full
          isFallback={data.isFallback}
          rows={data.rows}
          totalRoasts={data.stats.totalRoasts}
        />
      </div>
    </main>
  );
}
