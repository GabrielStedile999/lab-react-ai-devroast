"use client";

import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { tv, type VariantProps } from "tailwind-variants";

import { cn } from "@/lib/cn";

export const textareaVariants = tv({
  base: "min-h-32 rounded-none border bg-transparent px-4 py-3 [font-family:var(--font-jetbrains-mono)] text-[13px] leading-6 transition-colors duration-150 ease-out placeholder:text-[#4B5563] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
  variants: {
    fullWidth: {
      true: "w-full",
    },
    resize: {
      none: "resize-none",
      vertical: "resize-y",
    },
    tone: {
      dark: "border-[#2A2A2A] bg-[#050505] text-[#FAFAFA]",
      light: "border-zinc-200 bg-white text-zinc-950",
    },
  },
  defaultVariants: {
    fullWidth: false,
    resize: "vertical",
    tone: "dark",
  },
});

export type TextareaVariantProps = VariantProps<typeof textareaVariants>;

export interface TextareaProps
  extends ComponentPropsWithoutRef<"textarea">,
    TextareaVariantProps {}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, fullWidth, resize, tone, ...props }, ref) => {
    return (
      <textarea
        className={cn(textareaVariants({ fullWidth, resize, tone }), className)}
        ref={ref}
        {...props}
      />
    );
  },
);

Textarea.displayName = "Textarea";
