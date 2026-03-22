"use client";

import { ChevronDown } from "lucide-react";
import type { ChangeEvent } from "react";

import {
  type EditorLanguageId,
  editorLanguageOptions,
} from "@/lib/editor-languages";

interface LanguageSelectProps {
  onChange: (language: EditorLanguageId) => void;
  value: EditorLanguageId;
}

export function LanguageSelect({ onChange, value }: LanguageSelectProps) {
  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    onChange(event.target.value as EditorLanguageId);
  }

  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">Editor language</span>
      <select
        className="appearance-none border border-[#2A2A2A] bg-[#0F0F0F] px-3 py-1.5 pr-8 text-xs text-[#A0A0A0] outline-none transition-colors duration-150 ease-out hover:border-[#4B5563] focus:border-[#10B981] [font-family:var(--font-jetbrains-mono)]"
        onChange={handleChange}
        value={value}
      >
        <option value="auto">Auto detect</option>
        {editorLanguageOptions.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 size-3.5 text-[#4B5563]"
      />
    </label>
  );
}
