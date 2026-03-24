import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("home leaderboard preview uses a dedicated one-hour cache boundary", async () => {
  const file = new URL("./home-leaderboard-preview.tsx", import.meta.url);
  const source = await readFile(file, "utf8");

  assert.match(
    source,
    /async function getHomeLeaderboardPreviewData\(\) \{[\s\S]*?"use cache";[\s\S]*?cacheLife\(["']hours["']\);[\s\S]*?caller\.home\.getLeaderboardPreview\(\);[\s\S]*?\}/,
  );
  assert.doesNotMatch(
    source,
    /export async function HomeLeaderboardPreview\(\) \{[\s\S]*?"use cache";/,
  );
});
