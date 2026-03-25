import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("hero code input does not pull the full UI barrel into the client bundle", async () => {
  const file = new URL("./hero-code-input.tsx", import.meta.url);
  const source = await readFile(file, "utf8");

  assert.doesNotMatch(source, /from ["']@\/components\/ui["']/);
  assert.match(source, /from ["']@\/components\/ui\/button["']/);
  assert.match(source, /from ["']@\/components\/ui\/switch["']/);
});

test("hero code input uses the createRoast mutation contract", async () => {
  const file = new URL("./hero-code-input.tsx", import.meta.url);
  const source = await readFile(file, "utf8");

  assert.match(source, /trpc\.roastReports\.createRoast\.mutationOptions\(\)/);
  assert.doesNotMatch(source, /createMockRoast/);
});
