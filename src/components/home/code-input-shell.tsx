"use client";

import { type ChangeEvent, type KeyboardEvent, useMemo } from "react";

import { TerminalHeader } from "@/components/ui";

interface CodeInputShellProps {
  onChange: (value: string) => void;
  value: string;
}

export function CodeInputShell({ onChange, value }: CodeInputShellProps) {
  const lineCount = useMemo(() => {
    return Math.max(value.split("\n").length, 16);
  }, [value]);

  function handleChange(event: ChangeEvent<HTMLTextAreaElement>) {
    onChange(event.target.value);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Tab") {
      return;
    }

    event.preventDefault();

    const textarea = event.currentTarget;
    const { selectionEnd, selectionStart, value: currentValue } = textarea;
    const nextValue = `${currentValue.slice(0, selectionStart)}\t${currentValue.slice(selectionEnd)}`;

    onChange(nextValue);

    requestAnimationFrame(() => {
      textarea.selectionStart = selectionStart + 1;
      textarea.selectionEnd = selectionStart + 1;
    });
  }

  return (
    <div className="overflow-hidden border border-[#2A2A2A] bg-[#111111] shadow-[0_24px_80px_-52px_rgba(0,0,0,0.75)]">
      <TerminalHeader />

      <div className="grid grid-cols-[48px_minmax(0,1fr)]">
        <div className="flex flex-col items-end gap-1.5 border-r border-[#2A2A2A] bg-[#0F0F0F] px-3 py-4 text-xs leading-6 text-[#4B5563] [font-family:var(--font-jetbrains-mono)]">
          {Array.from({ length: lineCount }, (_, index) => {
            const lineNumber = index + 1;

            return <span key={`line-${lineNumber}`}>{lineNumber}</span>;
          })}
        </div>

        <textarea
          aria-label="Code input"
          className="min-h-[320px] w-full resize-none border-0 bg-transparent px-4 py-4 text-xs leading-6 text-[#A0A0A0] caret-[#10B981] outline-none [font-family:var(--font-jetbrains-mono)] placeholder:text-[#4B5563]"
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder="Paste your code here"
          spellCheck={false}
          value={value}
          wrap="off"
        />
      </div>
    </div>
  );
}
