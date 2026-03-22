import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("leaderboard route forces dynamic rendering for live server data", async () => {
  const file = new URL("./page.tsx", import.meta.url);
  const source = await readFile(file, "utf8");

  assert.match(source, /export const dynamic = "force-dynamic";/);
});
