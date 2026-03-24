import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

const pageFile = new URL("./page.tsx", import.meta.url);
const nextConfigFile = path.resolve(process.cwd(), "next.config.ts");

test("leaderboard route does not force dynamic rendering", async () => {
  const source = await readFile(pageFile, "utf8");

  assert.doesNotMatch(source, /export const dynamic = "force-dynamic";/);
});

test("next config enables cache components", async () => {
  const source = await readFile(nextConfigFile, "utf8");

  assert.match(source, /cacheComponents:\s*true/);
});
