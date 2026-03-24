import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

const appLayoutFile = path.resolve(process.cwd(), "src/app/(app)/layout.tsx");
const componentsLayoutFile = path.resolve(
  process.cwd(),
  "src/app/components/layout.tsx",
);

test("route layouts wrap SiteNavbar in suspense for cache components", async () => {
  const [appLayoutSource, componentsLayoutSource] = await Promise.all([
    readFile(appLayoutFile, "utf8"),
    readFile(componentsLayoutFile, "utf8"),
  ]);

  assert.match(appLayoutSource, /<Suspense fallback=\{null\}>/);
  assert.match(appLayoutSource, /<SiteNavbar \/>/);
  assert.match(componentsLayoutSource, /<Suspense fallback=\{null\}>/);
  assert.match(componentsLayoutSource, /<SiteNavbar \/>/);
  assert.match(
    componentsLayoutSource,
    /<Suspense fallback=\{null\}>\s*\{children\}\s*<\/Suspense>/,
  );
});
