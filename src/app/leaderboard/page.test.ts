import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

const pageFile = path.resolve(
  process.cwd(),
  "src/app/(app)/leaderboard/page.tsx",
);
const nextConfigFile = path.resolve(process.cwd(), "next.config.ts");
const forbiddenRouteCacheEscapes = [
  /export const dynamic\s*=\s*["']force-dynamic["']/,
  /export const revalidate\s*=\s*0\b/,
  /export const fetchCache\s*=\s*["'](?:force-no-store|default-no-store|only-no-store)["']/,
  /\b(?:unstable_)?noStore\s*\(/,
];

async function readNextConfigContract() {
  const source = await readFile(nextConfigFile, "utf8");
  const declarationMatch = source.match(
    /const\s+(\w+)\s*:\s*NextConfig\s*=\s*(\{[\s\S]*?\});/,
  );

  assert.ok(declarationMatch, "expected a typed nextConfig object declaration");

  const [, configName, objectLiteral] = declarationMatch;
  const exportMatch = source.match(/export\s+default\s+(\w+)\s*;/);

  assert.ok(
    exportMatch,
    "expected a default export for the Next config object",
  );

  return {
    configName,
    objectLiteral,
    defaultExport: exportMatch[1],
  };
}

test("leaderboard route avoids route-level cache escape hatches", async () => {
  const source = await readFile(pageFile, "utf8");

  for (const pattern of forbiddenRouteCacheEscapes) {
    assert.doesNotMatch(source, pattern);
  }
});

test("next config declares and exports a cache-components-enabled config object", async () => {
  const nextConfig = await readNextConfigContract();

  assert.match(nextConfig.objectLiteral, /cacheComponents\s*:\s*true\b/);
  assert.equal(nextConfig.configName, "nextConfig");
  assert.equal(nextConfig.defaultExport, "nextConfig");
});
