import { cacheLife } from "next/cache";
import { type BundledLanguage, codeToTokens, type TokensResult } from "shiki";

export const SHIKI_THEME = "vesper";

export type CodeLanguage = BundledLanguage;

export async function getHighlightedTokens(
  code: string,
  lang: CodeLanguage,
): Promise<TokensResult> {
  "use cache";
  cacheLife("hours");

  return codeToTokens(code, {
    lang,
    theme: SHIKI_THEME,
  });
}
