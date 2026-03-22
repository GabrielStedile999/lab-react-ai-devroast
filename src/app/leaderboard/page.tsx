import type { Metadata } from "next";

import { LeaderboardPage } from "@/components/leaderboard";

export const metadata: Metadata = {
  title: "Leaderboard | devroast",
  description:
    "Leaderboard for devroast backed by roast reports when available.",
};

export default function Leaderboard() {
  return <LeaderboardPage />;
}
