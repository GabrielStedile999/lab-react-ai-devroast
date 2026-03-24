import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("components route uses a local layout without the tRPC client provider", async () => {
  const file = new URL("./layout.tsx", import.meta.url);
  const source = await readFile(file, "utf8");

  assert.match(source, /SiteNavbar/);
  assert.doesNotMatch(source, /TRPCReactProvider/);
});

test("components route streams the server code block behind suspense", async () => {
  const file = new URL("./page.tsx", import.meta.url);
  const source = await readFile(file, "utf8");

  assert.match(source, /async function ComponentsShowcaseCodeBlock\(\)/);
  assert.match(source, /"use cache"/);
  assert.match(source, /cacheLife\(["']hours["']\)/);
  assert.match(source, /Suspense/);
  assert.match(source, /<Suspense fallback=\{null\}>/);
  assert.match(source, /<ComponentsShowcaseCodeBlock \/>/);
});
