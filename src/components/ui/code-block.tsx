import type { ComponentPropsWithoutRef } from "react";

import { cn } from "@/lib/cn";
import { type CodeLanguage, getHighlightedTokens } from "@/lib/shiki";

import { TerminalHeader } from "./terminal-header";

export interface CodeBlockProps
  extends Omit<ComponentPropsWithoutRef<"figure">, "children"> {
  code: string;
  filename?: string;
  lang: CodeLanguage;
  showLineNumbers?: boolean;
}

export async function CodeBlock({
  className,
  code,
  filename,
  lang,
  showLineNumbers = true,
  ...props
}: CodeBlockProps) {
  const { fg, tokens } = await getHighlightedTokens(code, lang);

  return (
    <figure
      className={cn(
        "overflow-hidden rounded-none border border-[#2A2A2A] bg-[#111111] shadow-[0_24px_80px_-52px_rgba(0,0,0,0.75)]",
        className,
      )}
      {...props}
    >
      <TerminalHeader caption={filename ?? `${lang}.txt`} />

      <div
        className={cn(
          "grid",
          showLineNumbers ? "grid-cols-[40px_minmax(0,1fr)]" : "grid-cols-1",
        )}
      >
        {showLineNumbers ? (
          <div className="flex flex-col gap-1.5 border-r border-[#2A2A2A] bg-[#0F0F0F] px-[10px] py-3 text-right text-[13px] text-[#4B5563] [font-family:var(--font-jetbrains-mono)]">
            {tokens.map((_, index) => (
              <span key={`line-number-${index + 1}`}>{index + 1}</span>
            ))}
          </div>
        ) : null}

        <pre
          className="overflow-x-auto px-3 py-3 text-[13px] leading-[1.846] [font-family:var(--font-jetbrains-mono)]"
          style={{ color: fg ?? "#A0A0A0" }}
        >
          <code>
            {tokens.map((line, index) => (
              <span
                className="block min-h-6 whitespace-pre"
                key={`line-${index + 1}`}
              >
                {line.length > 0
                  ? line.map((token) => (
                      <span
                        key={`${index}-${token.offset}`}
                        style={{ color: token.color ?? fg ?? "#A0A0A0" }}
                      >
                        {token.content}
                      </span>
                    ))
                  : " "}
              </span>
            ))}
          </code>
        </pre>
      </div>
    </figure>
  );
}
