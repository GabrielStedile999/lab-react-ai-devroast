import Link from "next/link";
import { Suspense } from "react";

import { CodeBlock } from "@/components/ui";
import { resolveCodeLanguage } from "@/lib/code-language";
import type { LeaderboardPageData } from "@/trpc/types";

export interface LeaderboardCodeRowProps {
  row: LeaderboardPageData["rows"][number];
}

function formatScore(score: number) {
  return Number.isInteger(score) ? score.toFixed(1) : score.toString();
}

export async function LeaderboardCodeRow({ row }: LeaderboardCodeRowProps) {
  return (
    <details className="group border-b border-[#2A2A2A] bg-[#050505] open:bg-[#070707]">
      <summary className="grid cursor-pointer list-none grid-cols-[50px_70px_minmax(0,1fr)_100px] items-start gap-6 px-5 py-4 text-left [font-family:var(--font-jetbrains-mono)] marker:content-none">
        <span
          className={
            row.rankTone === "accent" ? "text-[#F59E0B]" : "text-[#4B5563]"
          }
        >
          {row.rank}
        </span>
        <span className="font-bold text-[#EF4444]">
          {formatScore(row.score)}
        </span>
        <span className="min-w-0 text-xs leading-4 text-[#6B7280]">
          <span className="block truncate text-[#FAFAFA]">
            {row.previewLines[0]}
          </span>
          <span className="mt-1 block text-[11px] text-[#4B5563]">
            <span className="group-open:hidden">
              click to expand full snippet
            </span>
            <span className="hidden group-open:inline">click to collapse</span>
          </span>
        </span>
        <span className="text-right text-xs text-[#4B5563]">
          {row.language}
        </span>
      </summary>

      <div className="px-5 pb-4">
        <Link
          className="mb-3 inline-flex text-[11px] text-[#6B7280] transition-colors duration-150 ease-out hover:text-[#FAFAFA] [font-family:var(--font-jetbrains-mono)]"
          href={row.href}
        >
          {`$ open_rank_${row.rank}`}
        </Link>

        <div className="relative max-h-52 overflow-hidden transition-all duration-200 ease-out group-open:max-h-[720px]">
          <Suspense fallback={null}>
            <CodeBlock
              className="border-[#1F1F1F] bg-[#0B0B0B] shadow-none"
              code={row.sourceCode}
              lang={resolveCodeLanguage(row.language)}
            />
          </Suspense>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#050505] via-[#050505]/90 to-transparent transition-opacity duration-200 ease-out group-open:opacity-0" />
        </div>
      </div>
    </details>
  );
}
