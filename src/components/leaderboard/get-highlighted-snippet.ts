import type { LeaderboardPageData } from "@/trpc/types";

export function getHighlightedSnippet(
  rows: LeaderboardPageData["rows"],
): LeaderboardPageData["rows"][number] | null {
  return rows[0] ?? null;
}
