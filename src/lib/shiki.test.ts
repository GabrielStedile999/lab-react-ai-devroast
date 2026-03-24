import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("shared shiki token generation does not declare a cache-components boundary", async () => {
  const file = new URL("./shiki.ts", import.meta.url);
  const source = await readFile(file, "utf8");

  assert.doesNotMatch(source, /"use cache"/);
  assert.doesNotMatch(source, /cacheLife\(/);
});
