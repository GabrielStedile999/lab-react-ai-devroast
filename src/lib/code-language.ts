import type { CodeLanguage } from "@/lib/shiki";

export function resolveCodeLanguage(language: string): CodeLanguage {
  if (language === "bash") {
    return "shellscript";
  }

  switch (language) {
    case "javascript":
    case "typescript":
    case "python":
    case "sql":
    case "json":
    case "yaml":
    case "html":
    case "css":
    case "diff":
    case "java":
    case "go":
    case "rust":
    case "jsx":
    case "tsx":
      return language;
    default:
      return "javascript";
  }
}

export function getLanguageFileExtension(language: string) {
  switch (language) {
    case "javascript":
      return "js";
    case "typescript":
      return "ts";
    case "tsx":
      return "tsx";
    case "jsx":
      return "jsx";
    case "python":
      return "py";
    case "java":
      return "java";
    case "go":
      return "go";
    case "rust":
      return "rs";
    case "sql":
      return "sql";
    case "json":
      return "json";
    case "yaml":
      return "yml";
    case "bash":
      return "sh";
    case "html":
      return "html";
    case "css":
      return "css";
    case "diff":
      return "diff";
    default:
      return "txt";
  }
}
