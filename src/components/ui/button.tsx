"use client";

import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { tv, type VariantProps } from "tailwind-variants";

import { cn } from "@/lib/cn";

export const buttonVariants = tv({
  base: "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-none border border-transparent [font-family:var(--font-jetbrains-mono)] transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  variants: {
    variant: {
      primary: "bg-emerald-500 text-[#0A0A0A] enabled:hover:bg-emerald-400",
      secondary:
        "border-[#2A2A2A] bg-transparent text-[#FAFAFA] enabled:hover:bg-white/[0.04]",
      outline:
        "border-[#2A2A2A] bg-white text-[#0A0A0A] enabled:hover:bg-zinc-100",
      ghost:
        "border-[#2A2A2A] bg-transparent text-[#6B7280] enabled:hover:bg-white/[0.04] enabled:hover:text-[#FAFAFA]",
      destructive: "bg-[#EF4444] text-[#0A0A0A] enabled:hover:bg-[#f87171]",
    },
    size: {
      sm: "px-4 py-2 text-xs",
      md: "px-6 py-2.5 text-[13px]",
      lg: "px-7 py-3 text-sm",
      icon: "size-10 px-0 py-0",
    },
    fullWidth: {
      true: "w-full",
    },
  },
  compoundVariants: [
    {
      className: "font-medium",
      size: "md",
      variant: "primary",
    },
    {
      className: "font-normal",
      size: "md",
      variant: "secondary",
    },
    {
      className: "px-4 py-2 text-xs",
      size: "md",
      variant: "secondary",
    },
    {
      className: "font-normal",
      size: "md",
      variant: "ghost",
    },
    {
      className: "px-3 py-1.5 text-xs",
      size: "md",
      variant: "ghost",
    },
    {
      className: "font-normal",
      size: "md",
      variant: "outline",
    },
    {
      className: "font-medium",
      size: "md",
      variant: "destructive",
    },
  ],
  defaultVariants: {
    variant: "primary",
    size: "md",
    fullWidth: false,
  },
});

export type ButtonVariantProps = VariantProps<typeof buttonVariants>;

export interface ButtonProps
  extends ComponentPropsWithoutRef<"button">,
    ButtonVariantProps {}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, fullWidth, size, type = "button", variant, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ fullWidth, size, variant }), className)}
        ref={ref}
        type={type}
        {...props}
      />
    );
  },
);

Button.displayName = "Button";
