import hljs from "highlight.js/lib/core";
import bash from "highlight.js/lib/languages/bash";
import css from "highlight.js/lib/languages/css";
import diff from "highlight.js/lib/languages/diff";
import go from "highlight.js/lib/languages/go";
import java from "highlight.js/lib/languages/java";
import javascript from "highlight.js/lib/languages/javascript";
import json from "highlight.js/lib/languages/json";
import plaintext from "highlight.js/lib/languages/plaintext";
import python from "highlight.js/lib/languages/python";
import rust from "highlight.js/lib/languages/rust";
import sql from "highlight.js/lib/languages/sql";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import yaml from "highlight.js/lib/languages/yaml";

import type { EditorLanguageId } from "./editor-languages";

const registeredSubset = [
  "bash",
  "css",
  "diff",
  "go",
  "java",
  "javascript",
  "json",
  "plaintext",
  "python",
  "rust",
  "sql",
  "typescript",
  "xml",
  "yaml",
] as const;

hljs.registerLanguage("bash", bash);
hljs.registerLanguage("css", css);
hljs.registerLanguage("diff", diff);
hljs.registerLanguage("go", go);
hljs.registerLanguage("java", java);
hljs.registerLanguage("javascript", javascript);
hljs.registerLanguage("json", json);
hljs.registerLanguage("plaintext", plaintext);
hljs.registerLanguage("python", python);
hljs.registerLanguage("rust", rust);
hljs.registerLanguage("sql", sql);
hljs.registerLanguage("typescript", typescript);
hljs.registerLanguage("xml", xml);
hljs.registerLanguage("yaml", yaml);

function looksLikeJsx(code: string) {
  return (
    /<[A-Za-z][^>]*>/.test(code) &&
    /(className=|<\/[A-Za-z]|return\s*\(|=>\s*<)/.test(code)
  );
}

function looksLikeTs(code: string) {
  return (
    /:\s*[A-Z][\w<>,[\]\s|&?]+/.test(code) ||
    /interface\s+\w+/.test(code) ||
    /type\s+\w+\s*=/.test(code)
  );
}

function normalizeDetectedLanguage(
  language: string | undefined,
  code: string,
): EditorLanguageId {
  if (!language) {
    return "plaintext";
  }

  if (language === "xml") {
    return "html";
  }

  if (language === "javascript") {
    return looksLikeJsx(code) ? "jsx" : "javascript";
  }

  if (language === "typescript") {
    return looksLikeJsx(code) ? "tsx" : "typescript";
  }

  if (language === "plaintext") {
    return looksLikeJsx(code)
      ? looksLikeTs(code)
        ? "tsx"
        : "jsx"
      : "plaintext";
  }

  switch (language) {
    case "bash":
    case "css":
    case "diff":
    case "go":
    case "java":
    case "json":
    case "python":
    case "rust":
    case "sql":
    case "yaml":
      return language;
    default:
      return "plaintext";
  }
}

export async function detectEditorLanguage(
  code: string,
): Promise<EditorLanguageId> {
  const trimmedCode = code.trim();

  if (!trimmedCode) {
    return "plaintext";
  }

  const result = hljs.highlightAuto(trimmedCode, [...registeredSubset]);

  if (!result.language || result.relevance < 4) {
    return normalizeDetectedLanguage("plaintext", trimmedCode);
  }

  return normalizeDetectedLanguage(result.language, trimmedCode);
}
