import { cache } from "react";
import { type BundledLanguage, codeToTokens, type TokensResult } from "shiki";

export const SHIKI_THEME = "vesper";

export type CodeLanguage = BundledLanguage;

export const getHighlightedTokens = cache(
  async (code: string, lang: CodeLanguage): Promise<TokensResult> => {
    return codeToTokens(code, {
      lang,
      theme: SHIKI_THEME,
    });
  },
);
