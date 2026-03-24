"use client";

import {
  type FocusEvent,
  type KeyboardEvent,
  useMemo,
  useRef,
  useState,
} from "react";

import { TerminalHeader } from "@/components/ui/terminal-header";
import { useEditorShikiHighlighter } from "@/hooks/use-editor-shiki-highlighter";
import {
  type EditorLanguageId,
  getEditorLanguageLabel,
} from "@/lib/editor-languages";

import { LanguageSelect } from "./language-select";

export const MAX_CODE_CHARACTERS = 5000;

interface CodeInputShellProps {
  effectiveLanguage: EditorLanguageId;
  languageStatusLabel: string;
  onChange: (value: string) => void;
  onLanguageChange: (language: EditorLanguageId) => void;
  selectedLanguage: EditorLanguageId;
  value: string;
}

export function CodeInputShell({
  effectiveLanguage,
  languageStatusLabel,
  onChange,
  onLanguageChange,
  selectedLanguage,
  value,
}: CodeInputShellProps) {
  const { highlight, isReady } = useEditorShikiHighlighter();
  const [isEditorActive, setIsEditorActive] = useState(false);
  const highlightedRef = useRef<HTMLDivElement>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const lineCount = useMemo(
    () => Math.max(value.split("\n").length, 16),
    [value],
  );
  const highlightedHtml = useMemo(() => {
    if (!value || !isReady) {
      return "";
    }

    return highlight(value, effectiveLanguage);
  }, [effectiveLanguage, highlight, isReady, value]);
  const hasHighlight = isReady && highlightedHtml.length > 0;
  const characterCount = value.length;
  const isOverLimit = characterCount > MAX_CODE_CHARACTERS;

  function handleScroll() {
    const textarea = textareaRef.current;
    const highlighted = highlightedRef.current;
    const lineNumbers = lineNumbersRef.current;

    if (!textarea) {
      return;
    }

    if (highlighted) {
      highlighted.scrollTop = textarea.scrollTop;
      highlighted.scrollLeft = textarea.scrollLeft;
    }

    if (lineNumbers) {
      lineNumbers.scrollTop = textarea.scrollTop;
    }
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

  function handleEditorActivate() {
    setIsEditorActive(true);
    textareaRef.current?.focus();
  }

  function handleBlur(event: FocusEvent<HTMLTextAreaElement>) {
    const nextTarget = event.relatedTarget;

    if (
      nextTarget instanceof Node &&
      event.currentTarget.parentElement?.contains(nextTarget)
    ) {
      return;
    }

    setIsEditorActive(false);
  }

  return (
    <div className="overflow-hidden border border-[#2A2A2A] bg-[#111111] shadow-[0_24px_80px_-52px_rgba(0,0,0,0.75)]">
      <TerminalHeader caption={languageStatusLabel}>
        <LanguageSelect onChange={onLanguageChange} value={selectedLanguage} />
      </TerminalHeader>

      <div className="flex max-h-96 min-h-[320px] overflow-hidden bg-[#111111]">
        <div
          className="editor-gutter-scrollbar flex w-12 shrink-0 flex-col items-end gap-0 overflow-hidden border-r border-[#2A2A2A] bg-[#0F0F0F] px-3 py-4 select-none"
          ref={lineNumbersRef}
        >
          {Array.from({ length: lineCount }, (_, index) => (
            <span
              className="font-mono text-xs leading-[1.625] text-[#4B5563]"
              key={`line-${index + 1}`}
            >
              {index + 1}
            </span>
          ))}
          <span className="h-10 shrink-0" />
        </div>

        <div className="relative min-h-[320px] flex-1 bg-[#111111]">
          {hasHighlight ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden px-4 py-4 pb-10 text-left font-mono text-xs leading-[1.625] whitespace-pre [tab-size:2] [&_pre]:!m-0 [&_pre]:!bg-transparent [&_pre]:!p-0 [&_pre]:text-left [&_code]:!bg-transparent [&_code]:text-left [&_.line]:leading-[1.625]"
              // biome-ignore lint/security/noDangerouslySetInnerHtml: Shiki generates trusted HTML from the editor source string
              dangerouslySetInnerHTML={{ __html: highlightedHtml }}
              ref={highlightedRef}
            />
          ) : null}

          {!isEditorActive ? (
            <button
              aria-label="Activate code editor"
              className="absolute inset-0 z-10 cursor-text bg-transparent"
              onClick={handleEditorActivate}
              type="button"
            />
          ) : null}

          <textarea
            aria-label={`Code input, current language ${getEditorLanguageLabel(effectiveLanguage)}`}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            className={[
              "editor-scrollbar relative z-20 h-full min-h-[320px] w-full resize-none overflow-auto bg-transparent px-4 py-4 pb-10 text-left font-mono text-xs leading-[1.625] outline-none whitespace-pre [tab-size:2]",
              hasHighlight
                ? "text-transparent caret-[#10B981] selection:bg-white/10 selection:text-transparent"
                : "text-[#A0A0A0] caret-[#10B981] placeholder:text-[#4B5563]",
            ].join(" ")}
            onBlur={handleBlur}
            onChange={(event) => onChange(event.target.value)}
            onFocus={() => setIsEditorActive(true)}
            onKeyDown={handleKeyDown}
            onScroll={handleScroll}
            placeholder="Paste your code here"
            ref={textareaRef}
            spellCheck={false}
            value={value}
            wrap="off"
          />
        </div>
      </div>

      <div className="flex h-8 items-center justify-end border-t border-[#2A2A2A] bg-[#111111] px-4">
        <span
          className={[
            "font-mono text-[10px] tabular-nums",
            isOverLimit ? "text-[#EF4444]" : "text-[#4B5563]",
          ].join(" ")}
        >
          {characterCount.toLocaleString()}/
          {MAX_CODE_CHARACTERS.toLocaleString()}
        </span>
      </div>
    </div>
  );
}
