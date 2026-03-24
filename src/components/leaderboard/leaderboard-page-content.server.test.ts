import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("leaderboard page content stays server-rendered for async code highlighting", async () => {
  const file = new URL("./leaderboard-page-content.tsx", import.meta.url);
  const source = await readFile(file, "utf8");

  assert.equal(source.includes('"use client";'), false);
  assert.equal(source.includes('"use cache";'), true);
  assert.match(source, /cacheLife\(["']hours["']\)/);
});
