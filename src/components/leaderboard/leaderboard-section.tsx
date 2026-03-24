import Link from "next/link";
import { Suspense } from "react";

import { ScoreRing } from "@/components/analysis";
import { SectionTitle } from "@/components/ui";
import type { LeaderboardPageData } from "@/trpc/types";

import { LeaderboardCodeRow } from "./leaderboard-code-row";
import { TableRow } from "./table-row";

export interface LeaderboardSectionProps {
  averageScore: number;
  expandableCode?: boolean;
  full?: boolean;
  isFallback: boolean;
  rows: LeaderboardPageData["rows"];
  totalRoasts: number;
}

function formatTotalRoasts(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

export function LeaderboardSection({
  averageScore,
  expandableCode = false,
  full = false,
  isFallback,
  rows,
  totalRoasts,
}: LeaderboardSectionProps) {
  return (
    <section className="flex flex-col gap-6 px-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-3">
          <SectionTitle>shame_leaderboard</SectionTitle>
          <p className="text-sm text-[#4B5563] [font-family:var(--font-ibm-plex-mono)]">
            {"// the worst code on the internet, ranked by shame"}
          </p>
        </div>

        {!full ? (
          <Link
            className="inline-flex items-center justify-center whitespace-nowrap border border-[#2A2A2A] bg-transparent px-3 py-1.5 text-xs text-[#6B7280] transition-colors duration-150 ease-out hover:bg-white/[0.04] hover:text-[#FAFAFA] [font-family:var(--font-jetbrains-mono)]"
            href="/leaderboard"
          >
            {"$ view_all >>"}
          </Link>
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_220px] lg:items-start">
        <div className="overflow-hidden border border-[#2A2A2A] bg-[#050505]">
          <div className="grid h-10 grid-cols-[50px_70px_minmax(0,1fr)_100px] items-center gap-6 border-b border-[#2A2A2A] bg-[#0F0F0F] px-5 text-xs font-medium tracking-[0.02em] text-[#4B5563] [font-family:var(--font-jetbrains-mono)]">
            <span>#</span>
            <span>score</span>
            <span>code</span>
            <span className="text-right">lang</span>
          </div>

          {expandableCode
            ? rows.map((row) => (
                <Suspense fallback={null} key={row.id}>
                  <LeaderboardCodeRow row={row} />
                </Suspense>
              ))
            : rows.map((row) => (
                <TableRow
                  href={row.href}
                  key={row.id}
                  language={row.language}
                  previewLines={[...row.previewLines]}
                  rank={row.rank}
                  rankTone={row.rankTone}
                  score={row.score}
                  showRankPrefix={false}
                />
              ))}
        </div>

        <div className="flex flex-col items-center gap-4 border border-[#2A2A2A] bg-[#050505] px-6 py-8">
          <p className="text-center text-xs text-[#4B5563] [font-family:var(--font-jetbrains-mono)]">
            current average shame
          </p>
          <ScoreRing size={180} value={averageScore} />
        </div>
      </div>

      {full ? (
        <p className="text-center text-xs text-[#4B5563] [font-family:var(--font-ibm-plex-mono)]">
          {isFallback
            ? "database not seeded yet - showing static preview"
            : "live leaderboard from postgres"}
        </p>
      ) : (
        <p className="text-center text-xs text-[#4B5563] [font-family:var(--font-ibm-plex-mono)]">
          {`showing top ${rows.length} of ${formatTotalRoasts(totalRoasts)} .`}
          <Link
            className="ml-1 transition-colors duration-150 ease-out hover:text-[#FAFAFA]"
            href="/leaderboard"
          >
            view full leaderboard &gt;&gt;
          </Link>
        </p>
      )}
    </section>
  );
}
