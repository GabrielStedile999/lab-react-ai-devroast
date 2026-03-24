import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("code input shell imports only the terminal header primitive it needs", async () => {
  const file = new URL("./code-input-shell.tsx", import.meta.url);
  const source = await readFile(file, "utf8");

  assert.doesNotMatch(source, /from ["']@\/components\/ui["']/);
  assert.match(source, /from ["']@\/components\/ui\/terminal-header["']/);
});
