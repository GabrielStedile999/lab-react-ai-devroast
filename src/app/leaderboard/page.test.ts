import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

const pageFile = new URL("./page.tsx", import.meta.url);
const nextConfigFile = path.resolve(process.cwd(), "next.config.ts");
const forbiddenRouteCacheEscapes = [
  /export const dynamic\s*=\s*["']force-dynamic["']/,
  /export const revalidate\s*=\s*0\b/,
  /export const fetchCache\s*=\s*["'](?:force-no-store|default-no-store|only-no-store)["']/,
  /\b(?:unstable_)?noStore\s*\(/,
];

test("leaderboard route avoids route-level cache escape hatches", async () => {
  const source = await readFile(pageFile, "utf8");

  for (const pattern of forbiddenRouteCacheEscapes) {
    assert.doesNotMatch(source, pattern);
  }
});

test("next config exports cache components enabled", async () => {
  const { default: nextConfig } = await import(nextConfigFile);

  assert.equal(typeof nextConfig, "object");
  assert.equal(nextConfig?.cacheComponents, true);
});
