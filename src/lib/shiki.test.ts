import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("shiki token generation uses a cache-components boundary", async () => {
  const file = new URL("./shiki.ts", import.meta.url);
  const source = await readFile(file, "utf8");

  assert.match(
    source,
    /export async function getHighlightedTokens\([\s\S]*?code: string,[\s\S]*?lang: CodeLanguage,[\s\S]*?Promise<TokensResult> \{[\s\S]*?"use cache";[\s\S]*?cacheLife\(["']hours["']\);[\s\S]*?codeToTokens\(code, \{[\s\S]*?lang,[\s\S]*?theme: SHIKI_THEME,[\s\S]*?\}\);[\s\S]*?\}/,
  );
});
