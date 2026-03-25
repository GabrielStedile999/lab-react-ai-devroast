import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

const roastResultPageFile = path.resolve(
  process.cwd(),
  "src/components/roast-result/page.tsx",
);

test("RoastResultPage keeps share roast visibly inactive until sharing exists", async () => {
  const source = await readFile(roastResultPageFile, "utf8");

  assert.match(source, /<span/);
  assert.match(source, /aria-disabled=\{true\}/);
  assert.match(source, /cursor-not-allowed/);
  assert.match(source, /share_roast/);
  assert.doesNotMatch(source, /href=\{`\/roast\/\$\{roast\.id\}`\}/);
  assert.doesNotMatch(source, /<Link/);
});
