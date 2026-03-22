export type EditorLanguageId =
  | "auto"
  | "plaintext"
  | "javascript"
  | "typescript"
  | "tsx"
  | "jsx"
  | "python"
  | "java"
  | "go"
  | "rust"
  | "sql"
  | "json"
  | "yaml"
  | "bash"
  | "html"
  | "css"
  | "diff";

export interface EditorLanguageOption {
  id: Exclude<EditorLanguageId, "auto">;
  label: string;
  loadShiki?: () => Promise<{ default: import("shiki").LanguageInput }>;
  shiki: string;
}

export const editorLanguageOptions: EditorLanguageOption[] = [
  { id: "plaintext", label: "Plaintext", shiki: "text" },
  {
    id: "javascript",
    label: "JavaScript",
    loadShiki: () => import("@shikijs/langs/javascript"),
    shiki: "javascript",
  },
  {
    id: "typescript",
    label: "TypeScript",
    loadShiki: () => import("@shikijs/langs/typescript"),
    shiki: "typescript",
  },
  {
    id: "tsx",
    label: "TSX",
    loadShiki: () => import("@shikijs/langs/tsx"),
    shiki: "tsx",
  },
  {
    id: "jsx",
    label: "JSX",
    loadShiki: () => import("@shikijs/langs/jsx"),
    shiki: "jsx",
  },
  {
    id: "python",
    label: "Python",
    loadShiki: () => import("@shikijs/langs/python"),
    shiki: "python",
  },
  {
    id: "java",
    label: "Java",
    loadShiki: () => import("@shikijs/langs/java"),
    shiki: "java",
  },
  {
    id: "go",
    label: "Go",
    loadShiki: () => import("@shikijs/langs/go"),
    shiki: "go",
  },
  {
    id: "rust",
    label: "Rust",
    loadShiki: () => import("@shikijs/langs/rust"),
    shiki: "rust",
  },
  {
    id: "sql",
    label: "SQL",
    loadShiki: () => import("@shikijs/langs/sql"),
    shiki: "sql",
  },
  {
    id: "json",
    label: "JSON",
    loadShiki: () => import("@shikijs/langs/json"),
    shiki: "json",
  },
  {
    id: "yaml",
    label: "YAML",
    loadShiki: () => import("@shikijs/langs/yaml"),
    shiki: "yaml",
  },
  {
    id: "bash",
    label: "Bash",
    loadShiki: () => import("@shikijs/langs/bash"),
    shiki: "bash",
  },
  {
    id: "html",
    label: "HTML",
    loadShiki: () => import("@shikijs/langs/html"),
    shiki: "html",
  },
  {
    id: "css",
    label: "CSS",
    loadShiki: () => import("@shikijs/langs/css"),
    shiki: "css",
  },
  {
    id: "diff",
    label: "Diff",
    loadShiki: () => import("@shikijs/langs/diff"),
    shiki: "diff",
  },
];

export const editorLanguageMap = new Map(
  editorLanguageOptions.map((option) => [option.id, option]),
);

export function getEditorLanguageLabel(language: EditorLanguageId) {
  if (language === "auto") {
    return "Auto detect";
  }

  return editorLanguageMap.get(language)?.label ?? "Plaintext";
}
