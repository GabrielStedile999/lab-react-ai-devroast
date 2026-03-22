import bash from "@shikijs/langs/bash";
import css from "@shikijs/langs/css";
import diff from "@shikijs/langs/diff";
import go from "@shikijs/langs/go";
import html from "@shikijs/langs/html";
import java from "@shikijs/langs/java";
import javascript from "@shikijs/langs/javascript";
import json from "@shikijs/langs/json";
import jsx from "@shikijs/langs/jsx";
import python from "@shikijs/langs/python";
import rust from "@shikijs/langs/rust";
import sql from "@shikijs/langs/sql";
import tsx from "@shikijs/langs/tsx";
import typescript from "@shikijs/langs/typescript";
import yaml from "@shikijs/langs/yaml";
import vesper from "@shikijs/themes/vesper";
import type { ThemedToken } from "@shikijs/types";
import type { LanguageInput } from "shiki";
import { createHighlighterCore } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

import { type EditorLanguageId, editorLanguageMap } from "./editor-languages";

export const EDITOR_THEME_FOREGROUND = "#A0A0A0";
export const EDITOR_THEME_NAME = "vesper";

const highlighterPromise = createHighlighterCore({
  engine: createJavaScriptRegexEngine(),
  langs: [
    bash,
    css,
    diff,
    go,
    html,
    java,
    javascript,
    jsx,
    json,
    python,
    rust,
    sql,
    typescript,
    tsx,
    yaml,
  ],
  themes: [vesper],
});

function toPlainLines(code: string) {
  const source = code.length === 0 ? [""] : code.split("\n");

  return source.map((line): ThemedToken[] => [
    {
      color: EDITOR_THEME_FOREGROUND,
      content: line,
      offset: 0,
    },
  ]);
}

export async function getEditorHighlightedLines(
  code: string,
  language: EditorLanguageId,
) {
  if (language === "auto" || language === "plaintext") {
    return toPlainLines(code);
  }

  const highlighter = await highlighterPromise;
  const languageOption = editorLanguageMap.get(language);

  if (!languageOption) {
    return toPlainLines(code);
  }

  const loadedLanguages = highlighter.getLoadedLanguages();

  if (
    !loadedLanguages.includes(languageOption.shiki) &&
    languageOption.loadShiki
  ) {
    const loadedLanguage = await languageOption.loadShiki();
    await highlighter.loadLanguage(loadedLanguage.default as LanguageInput);
  }

  const { tokens } = await highlighter.codeToTokens(code || " ", {
    lang: languageOption.shiki,
    theme: EDITOR_THEME_NAME,
  });

  return tokens;
}
