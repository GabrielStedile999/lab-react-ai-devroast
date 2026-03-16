"use client";

import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { tv, type VariantProps } from "tailwind-variants";

import { cn } from "@/lib/cn";

export const inputVariants = tv({
  base: "rounded-none border bg-transparent px-4 [font-family:var(--font-jetbrains-mono)] transition-colors duration-150 ease-out placeholder:text-[#4B5563] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
  variants: {
    fullWidth: {
      true: "w-full",
    },
    size: {
      sm: "h-9 text-xs",
      md: "h-10 text-[13px]",
      lg: "h-11 text-sm",
    },
    tone: {
      dark: "border-[#2A2A2A] bg-[#050505] text-[#FAFAFA]",
      light: "border-zinc-200 bg-white text-zinc-950",
    },
  },
  defaultVariants: {
    fullWidth: false,
    size: "md",
    tone: "dark",
  },
});

export type InputVariantProps = VariantProps<typeof inputVariants>;

export interface InputProps
  extends Omit<ComponentPropsWithoutRef<"input">, "size">,
    InputVariantProps {}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, fullWidth, size, tone, type = "text", ...props }, ref) => {
    return (
      <input
        className={cn(inputVariants({ fullWidth, size, tone }), className)}
        ref={ref}
        type={type}
        {...props}
      />
    );
  },
);

Input.displayName = "Input";
