import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

const leaderboardPageContentFile = path.resolve(
  process.cwd(),
  "src/components/leaderboard/leaderboard-page-content.tsx",
);
const leaderboardCodeRowFile = path.resolve(
  process.cwd(),
  "src/components/leaderboard/leaderboard-code-row.tsx",
);
const leaderboardSectionFile = path.resolve(
  process.cwd(),
  "src/components/leaderboard/leaderboard-section.tsx",
);
const roastResultPageFile = path.resolve(
  process.cwd(),
  "src/components/roast-result/page.tsx",
);

test("server code block usages are wrapped in suspense boundaries", async () => {
  const [
    leaderboardPageContentSource,
    leaderboardCodeRowSource,
    leaderboardSectionSource,
    roastPageSource,
  ] = await Promise.all([
    readFile(leaderboardPageContentFile, "utf8"),
    readFile(leaderboardCodeRowFile, "utf8"),
    readFile(leaderboardSectionFile, "utf8"),
    readFile(roastResultPageFile, "utf8"),
  ]);

  assert.match(leaderboardPageContentSource, /<Suspense fallback=\{null\}>/);
  assert.match(leaderboardCodeRowSource, /<Suspense fallback=\{null\}>/);
  assert.match(
    leaderboardSectionSource,
    /<Suspense fallback=\{null\} key=\{row\.id\}>/,
  );
  assert.match(leaderboardSectionSource, /<LeaderboardCodeRow row=\{row\} \/>/);
  assert.match(roastPageSource, /<Suspense fallback=\{null\}>/);
});
