"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LanguageInput } from "shiki";
import type { HighlighterCore } from "shiki/core";

import {
  type EditorLanguageId,
  editorLanguageMap,
  editorLanguageOptions,
} from "@/lib/editor-languages";

let highlighterPromise: Promise<HighlighterCore> | null = null;
let highlighterInstance: HighlighterCore | null = null;

const loadedLanguages = new Set<string>();
const pendingLoads = new Map<string, Promise<void>>();

async function getHighlighter(): Promise<HighlighterCore> {
  if (highlighterInstance) {
    return highlighterInstance;
  }

  if (!highlighterPromise) {
    highlighterPromise = initHighlighter();
  }

  return highlighterPromise;
}

async function initHighlighter(): Promise<HighlighterCore> {
  const [
    { createHighlighterCore },
    { createJavaScriptRegexEngine },
    { default: vesper },
  ] = await Promise.all([
    import("shiki/core"),
    import("shiki/engine/javascript"),
    import("@shikijs/themes/vesper"),
  ]);

  const eagerLanguageImports = await Promise.all(
    editorLanguageOptions
      .filter((language) =>
        [
          "javascript",
          "typescript",
          "tsx",
          "jsx",
          "json",
          "yaml",
          "bash",
          "sql",
          "python",
        ].includes(language.id),
      )
      .map(async (language) => {
        if (!language.loadShiki) {
          return null;
        }

        const loaded = await language.loadShiki();
        loadedLanguages.add(language.shiki);
        return loaded.default;
      }),
  );

  const instance = await createHighlighterCore({
    engine: createJavaScriptRegexEngine(),
    langs: eagerLanguageImports.filter(Boolean) as LanguageInput[],
    themes: [vesper],
  });

  highlighterInstance = instance;
  return instance;
}

async function ensureLanguageLoaded(
  highlighter: HighlighterCore,
  language: Exclude<EditorLanguageId, "auto">,
) {
  const option = editorLanguageMap.get(language);

  if (!option || !option.loadShiki || loadedLanguages.has(option.shiki)) {
    return;
  }

  if (pendingLoads.has(option.shiki)) {
    return pendingLoads.get(option.shiki);
  }

  const loadPromise = (async () => {
    const loadedLanguage = await option.loadShiki?.();

    if (!loadedLanguage) {
      return;
    }

    await highlighter.loadLanguage(loadedLanguage.default);
    loadedLanguages.add(option.shiki);
  })();

  pendingLoads.set(option.shiki, loadPromise);

  try {
    await loadPromise;
  } finally {
    pendingLoads.delete(option.shiki);
  }
}

function escapeHtml(text: string) {
  return `<pre style="background:transparent;margin:0;padding:0"><code>${text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")}</code></pre>`;
}

export function useEditorShikiHighlighter() {
  const [isReady, setIsReady] = useState(false);
  const [, setLanguageVersion] = useState(0);
  const highlighterRef = useRef<HighlighterCore | null>(null);

  useEffect(() => {
    let cancelled = false;

    void getHighlighter().then((highlighter) => {
      if (cancelled) {
        return;
      }

      highlighterRef.current = highlighter;
      setIsReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const highlight = useCallback((code: string, language: EditorLanguageId) => {
    const highlighter = highlighterRef.current;

    if (!code) {
      return "";
    }

    if (!highlighter || language === "auto" || language === "plaintext") {
      return escapeHtml(code);
    }

    const option = editorLanguageMap.get(language);

    if (!option) {
      return escapeHtml(code);
    }

    if (!loadedLanguages.has(option.shiki)) {
      void ensureLanguageLoaded(highlighter, language).then(() => {
        setLanguageVersion((version) => version + 1);
      });

      return escapeHtml(code);
    }

    try {
      return highlighter.codeToHtml(code, {
        lang: option.shiki,
        theme: "vesper",
      });
    } catch {
      return escapeHtml(code);
    }
  }, []);

  return { highlight, isReady };
}
