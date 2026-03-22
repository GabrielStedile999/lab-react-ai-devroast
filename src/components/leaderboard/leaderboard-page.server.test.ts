import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("leaderboard page uses suspense without hydration prefetch scaffolding", async () => {
  const file = new URL("./leaderboard-page.tsx", import.meta.url);
  const source = await readFile(file, "utf8");

  assert.equal(source.includes("HydrateClient"), false);
  assert.equal(source.includes("prefetch("), false);
  assert.match(source, /<Suspense fallback={<LeaderboardPageSkeleton \/>}>/);
  assert.match(source, /<LeaderboardPageContent \/>/);
});
