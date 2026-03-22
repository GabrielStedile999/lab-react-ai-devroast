import assert from "node:assert/strict";
import test from "node:test";

import type { LeaderboardPageData } from "@/trpc/types";

import { getHighlightedSnippet } from "./leaderboard-page-content";

function createRow(
  overrides: Partial<LeaderboardPageData["rows"][number]> = {},
): LeaderboardPageData["rows"][number] {
  return {
    href: "/roasts/1",
    id: "row-1",
    language: "typescript",
    previewLines: ["const bad = true;"],
    rank: 1,
    rankTone: "accent",
    score: 1.2,
    sourceCode: "const bad = true;",
    ...overrides,
  };
}

test("getHighlightedSnippet returns the top row when data exists", () => {
  const row = createRow();

  assert.equal(getHighlightedSnippet([row]), row);
});

test("getHighlightedSnippet returns null when the leaderboard is empty", () => {
  assert.equal(getHighlightedSnippet([]), null);
});
